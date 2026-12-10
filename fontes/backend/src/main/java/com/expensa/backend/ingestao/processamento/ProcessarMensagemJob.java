package com.expensa.backend.ingestao.processamento;

import com.expensa.backend.categoria.CategoriaRepository;
import com.expensa.backend.ingestao.RascunhoEntity;
import com.expensa.backend.ingestao.RascunhoRepository;
import com.expensa.backend.mensagem.AnexoEntity;
import com.expensa.backend.mensagem.AnexoRepository;
import com.expensa.backend.mensagem.MensagemEntity;
import com.expensa.backend.mensagem.MensagemRepository;
import com.expensa.backend.mensagem.enums.StatusMensagemEnum;
import com.expensa.backend.mensagem.enums.TipoMensagemEnum;
import java.math.BigDecimal;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.jobrunr.jobs.annotations.Job;
import org.jobrunr.jobs.lambdas.JobRequestHandler;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

/**
 * Roda no worker: lê a mensagem com o {@link ProcessadorDeMensagem} e grava o
 * rascunho ({@code RASCUNHO}), ou marca {@code ERRO} com um texto para o usuário.
 * Só busca a mensagem junto com o {@code usuarioId} do job.
 */
@Slf4j
@Component
@RequiredArgsConstructor
public class ProcessarMensagemJob implements JobRequestHandler<ProcessarMensagemRequest> {

    static final String ERRO_DE_LEITURA = "Não consegui entender. Tente de novo, falando o valor e o local.";

    /** Data que a IA devolver fora desta janela é descartada (fica a hora do envio). */
    private static final Duration JANELA_DE_DATA = Duration.ofDays(366);

    private final MensagemRepository mensagens;
    private final AnexoRepository anexos;
    private final RascunhoRepository rascunhos;
    private final CategoriaRepository categorias;
    private final ProcessadorDeMensagem processador;
    private final Clock relogio;

    @Override
    @Job(name = "Processar mensagem %0", retries = 2)
    @Transactional
    public void run(ProcessarMensagemRequest pedido) {
        Long usuarioId = pedido.usuarioId();
        MensagemEntity mensagem = mensagens.findByIdAndUsuarioId(pedido.mensagemId(), usuarioId).orElse(null);
        // Descartada ou já processada (por exemplo, numa nova tentativa do job).
        if (mensagem == null || !mensagem.estaEm(StatusMensagemEnum.PROCESSANDO)) {
            return;
        }

        LeituraDaMensagem leitura;
        try {
            leitura = processador.ler(entrada(mensagem, usuarioId));
        } catch (RuntimeException ex) {
            log.warn("Falha ao ler a mensagem {}", mensagem.getId(), ex);
            mensagem.marcarErro(ERRO_DE_LEITURA);
            anexos.deleteByMensagemIdAndUsuarioId(mensagem.getId(), usuarioId);
            return;
        }

        rascunhos.save(rascunho(mensagem, leitura, usuarioId));
        mensagem.marcarRascunho();
    }

    private EntradaDaLeitura entrada(MensagemEntity mensagem, Long usuarioId) {
        AnexoEntity anexo = mensagem.getTipo() == TipoMensagemEnum.AUDIO
                ? anexos.findByMensagemIdAndUsuarioId(mensagem.getId(), usuarioId).orElse(null)
                : null;
        var disponiveis = categorias.findDisponiveisPara(usuarioId).stream()
                .map(c -> new EntradaDaLeitura.CategoriaDisponivel(c.getId(), c.getNome()))
                .toList();
        return new EntradaDaLeitura(mensagem.getTipo(), mensagem.getTexto(),
                anexo == null ? null : anexo.getConteudo(), anexo == null ? null : anexo.getMimeType(),
                disponiveis, relogio.instant());
    }

    /** Confere de novo o que veio do processador: o que não passar fica nulo, para o usuário preencher. */
    private RascunhoEntity rascunho(MensagemEntity mensagem, LeituraDaMensagem leitura, Long usuarioId) {
        Instant agora = relogio.instant();
        Instant dataHora = leitura.dataHora() != null
                && leitura.dataHora().isAfter(agora.minus(JANELA_DE_DATA))
                && leitura.dataHora().isBefore(agora.plus(Duration.ofDays(1)))
                ? leitura.dataHora() : agora;

        var rascunho = new RascunhoEntity(mensagem, dataHora);
        rascunho.setTranscricao(cortar(leitura.transcricao(), 2000));
        rascunho.setValor(valorValido(leitura.valor()));
        rascunho.setDescricao(cortar(leitura.descricao(), 140));
        rascunho.setFormaPagamento(leitura.formaPagamento());
        rascunho.setConta(cortar(leitura.conta(), 60));
        rascunho.setConfianca(confiancaValida(leitura.confianca()));
        if (leitura.categoriaId() != null) {
            rascunho.setCategoria(categorias.findUsavel(leitura.categoriaId(), usuarioId).orElse(null));
        }
        return rascunho;
    }

    private static BigDecimal valorValido(BigDecimal valor) {
        if (valor == null || valor.signum() <= 0 || valor.compareTo(new BigDecimal("9999999999.99")) > 0) {
            return null;
        }
        return valor.setScale(2, java.math.RoundingMode.HALF_UP);
    }

    private static BigDecimal confiancaValida(BigDecimal confianca) {
        if (confianca == null || confianca.signum() < 0 || confianca.compareTo(BigDecimal.ONE) > 0) {
            return null;
        }
        return confianca.setScale(2, java.math.RoundingMode.HALF_UP);
    }

    private static String cortar(String texto, int maximo) {
        if (texto == null || texto.isBlank()) {
            return null;
        }
        String limpo = texto.strip();
        return limpo.length() <= maximo ? limpo : limpo.substring(0, maximo);
    }
}
