package com.expensa.backend.ingestao.mensagens;

import com.expensa.backend.comum.erro.excecoes.ConteudoGrandeDemaisException;
import com.expensa.backend.comum.erro.excecoes.ConteudoNaoSuportadoException;
import com.expensa.backend.comum.erro.excecoes.EntradaInvalidaException;
import com.expensa.backend.comum.erro.excecoes.MuitasRequisicoesException;
import com.expensa.backend.comum.erro.excecoes.RecursoNaoEncontradoException;
import com.expensa.backend.comum.tempo.FusoHorario;
import com.expensa.backend.ingestao.RascunhoRepository;
import com.expensa.backend.ingestao.processamento.FilaDeMensagens;
import com.expensa.backend.ingestao.rascunhos.RascunhoDto;
import com.expensa.backend.mensagem.AnexoEntity;
import com.expensa.backend.mensagem.AnexoRepository;
import com.expensa.backend.mensagem.MensagemEntity;
import com.expensa.backend.mensagem.MensagemRepository;
import com.expensa.backend.mensagem.enums.FormatoDeAudioEnum;
import com.expensa.backend.mensagem.enums.StatusMensagemEnum;
import java.io.IOException;
import java.io.UncheckedIOException;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.time.LocalDate;
import java.util.Map;
import lombok.RequiredArgsConstructor;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionTemplate;
import org.springframework.web.multipart.MultipartFile;

/**
 * Recebe o que o usuário manda para registrar um gasto (áudio ou texto), grava e
 * põe na fila. O resultado sai por {@link #buscar}, que o front consulta até o
 * status sair de {@code PROCESSANDO}.
 *
 * <p>O envio tem três passos, nesta ordem: validar a entrada (sem banco), gravar
 * numa transação curta e, depois do commit, enfileirar. Nunca enfileire dentro da
 * transação: o JobRunr pega outra conexão do pool, e cada envio seguraria duas ao
 * mesmo tempo (ver {@link FilaDeMensagens}).
 */
@Service
@RequiredArgsConstructor
public class MensagemService {

    /** Mesmo limite do gravador do front ({@code DURACAO_MAXIMA_SEGUNDOS}). */
    static final int DURACAO_MAXIMA_SEGUNDOS = 60;
    /** 60 s de áudio comprimido ficam bem abaixo disso. Igual ao {@code max-file-size}. */
    static final long TAMANHO_MAXIMO_BYTES = 5L * 1024 * 1024;
    /** Cada mensagem custa uma chamada de IA: limites por usuário. */
    static final int MAXIMO_POR_MINUTO = 10;
    static final int MAXIMO_POR_DIA = 200;

    private final MensagemRepository mensagens;
    private final AnexoRepository anexos;
    private final RascunhoRepository rascunhos;
    private final FilaDeMensagens fila;
    private final TransactionTemplate transacao;
    private final JdbcTemplate jdbc;
    private final Clock relogio;

    /**
     * @param duracaoSegundos informada pelo cliente; só é usada como referência
     *     (o {@code .webm} do Chrome sai sem duração). O limite real é o tamanho.
     */
    public MensagemDto enviarAudio(Long usuarioId, MultipartFile audio, Integer duracaoSegundos) {
        if (audio == null || audio.isEmpty()) {
            throw new EntradaInvalidaException(Map.of("audio", "Envie o áudio."));
        }
        if (audio.getSize() > TAMANHO_MAXIMO_BYTES) {
            throw new ConteudoGrandeDemaisException("O áudio é grande demais.");
        }
        if (duracaoSegundos != null && duracaoSegundos > DURACAO_MAXIMA_SEGUNDOS) {
            throw new ConteudoGrandeDemaisException(
                    "O áudio pode ter no máximo " + DURACAO_MAXIMA_SEGUNDOS + " segundos.");
        }

        byte[] conteudo = lerConteudo(audio);
        FormatoDeAudioEnum formato = FormatoDeAudioEnum.detectar(conteudo)
                .orElseThrow(() -> new ConteudoNaoSuportadoException(
                        "Formato de áudio não suportado. Grave de novo pelo app."));

        // O áudio já foi lido acima, sem conexão presa: a transação só grava.
        MensagemDto gravada = transacao.execute(status -> {
            exigirDentroDoLimite(usuarioId);
            var mensagem = mensagens.save(MensagemEntity.deAudio(usuarioId, duracaoSegundos == null ? 0 : duracaoSegundos));
            anexos.save(new AnexoEntity(mensagem, formato, conteudo));
            return MensagemDto.de(mensagem, null);
        });
        fila.enfileirar(gravada.id(), usuarioId);
        return gravada;
    }

    public MensagemDto enviarTexto(Long usuarioId, String texto) {
        MensagemDto gravada = transacao.execute(status -> {
            exigirDentroDoLimite(usuarioId);
            return MensagemDto.de(mensagens.save(MensagemEntity.deTexto(usuarioId, texto.strip())), null);
        });
        fila.enfileirar(gravada.id(), usuarioId);
        return gravada;
    }

    /** A mensagem e, se já estiver em {@code RASCUNHO}, o rascunho. De outro usuário: 404. */
    @Transactional(readOnly = true)
    public MensagemDto buscar(Long usuarioId, Long mensagemId) {
        var mensagem = mensagens.findByIdAndUsuarioId(mensagemId, usuarioId)
                .orElseThrow(() -> new RecursoNaoEncontradoException("Mensagem não encontrada."));
        RascunhoDto rascunho = mensagem.estaEm(StatusMensagemEnum.RASCUNHO)
                ? rascunhos.findByMensagemIdAndUsuarioId(mensagemId, usuarioId).map(RascunhoDto::de).orElse(null)
                : null;
        return MensagemDto.de(mensagem, rascunho);
    }

    /**
     * Chame dentro da transação que grava a mensagem. O lock por usuário faz a
     * contagem e o insert de envios simultâneos da mesma pessoa acontecerem um de
     * cada vez: sem ele, todos liam a mesma contagem e passavam juntos. O lock é
     * do Postgres e sai sozinho no commit ou no rollback.
     */
    private void exigirDentroDoLimite(Long usuarioId) {
        jdbc.query("select pg_advisory_xact_lock(?)", resultado -> null, usuarioId);
        Instant agora = relogio.instant();
        if (mensagens.countByUsuarioIdAndCriadoEmAfter(usuarioId, agora.minus(Duration.ofMinutes(1))) >= MAXIMO_POR_MINUTO) {
            throw new MuitasRequisicoesException("Muitos envios seguidos. Espere um minuto e tente de novo.");
        }
        Instant inicioDoDia = LocalDate.now(relogio.withZone(FusoHorario.BRASIL))
                .atStartOfDay(FusoHorario.BRASIL).toInstant();
        if (mensagens.countByUsuarioIdAndCriadoEmAfter(usuarioId, inicioDoDia) >= MAXIMO_POR_DIA) {
            throw new MuitasRequisicoesException("Você chegou ao limite de registros de hoje. Volte amanhã.");
        }
    }

    private static byte[] lerConteudo(MultipartFile arquivo) {
        try {
            return arquivo.getBytes();
        } catch (IOException ex) {
            throw new UncheckedIOException(ex);
        }
    }
}
