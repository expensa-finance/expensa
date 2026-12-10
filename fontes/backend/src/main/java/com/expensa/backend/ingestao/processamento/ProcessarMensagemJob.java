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
import java.math.RoundingMode;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.jobrunr.jobs.annotations.Job;
import org.jobrunr.jobs.lambdas.JobRequestHandler;
import org.jobrunr.server.runner.ThreadLocalJobContext;
import org.springframework.stereotype.Component;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.support.TransactionTemplate;

/**
 * Roda no worker: lê a mensagem com o {@link ProcessadorDeMensagem} e grava o
 * rascunho ({@code RASCUNHO}), ou marca {@code ERRO} com um texto para o usuário.
 * A leitura (IA) fica fora de transação. Só busca a mensagem junto com o
 * {@code usuarioId} do job, e só grava se ela ainda estiver em {@code PROCESSANDO}.
 */
@Slf4j
@Component
@RequiredArgsConstructor
public class ProcessarMensagemJob implements JobRequestHandler<ProcessarMensagemRequest> {

    static final String ERRO_DE_LEITURA = "Não consegui entender. Tente de novo, falando o valor e o local.";

    static final String ERRO_AUDIO_VAZIO = "Não ouvi nada no áudio. Tente gravar de novo.";

    static final String ERRO_AGORA = "Não consegui processar agora. Tente de novo em instantes.";

    /** Data que a IA devolver fora desta janela é descartada (fica a hora do envio). */
    private static final Duration JANELA_DE_DATA = Duration.ofDays(366);

    private final MensagemRepository mensagens;
    private final AnexoRepository anexos;
    private final RascunhoRepository rascunhos;
    private final CategoriaRepository categorias;
    private final ProcessadorDeMensagem processador;
    private final Clock relogio;
    private final PlatformTransactionManager transacoes;

    @Override
    @Job(name = "Processar mensagem %0", retries = 2)
    public void run(ProcessarMensagemRequest pedido) {
        EntradaDaLeitura entrada = carregar(pedido);
        if (entrada == null) {
            return;
        }

        LeituraDaMensagem leitura;
        try {
            leitura = processador.ler(entrada);
        } catch (FalhaDeLeitura ex) {
            registrar(false, pedido, ex);
            finalizarComErro(pedido, ex.textoParaUsuario());
            return;
        } catch (FalhaDeConfiguracao ex) {
            registrar(true, pedido, ex);
            finalizarComErro(pedido, ERRO_AGORA);
            return;
        } catch (FalhaTemporaria ex) {
            registrar(false, pedido, ex);
            if (ultimaTentativa()) {
                finalizarComErro(pedido, ERRO_AGORA);
                return;
            }
            throw ex;
        } catch (RuntimeException ex) {
            log.warn("Falha ao ler a mensagem {}: {} status={} code={} type={}",
                    pedido.mensagemId(), ex.getClass().getSimpleName(), null, null, null);
            finalizarComErro(pedido, ERRO_DE_LEITURA);
            return;
        }
        gravar(pedido, leitura);
    }

    /**
     * Tentativas 1 e 2 ({@code amountOfFailures} 0 e 1) deixam o JobRunr repetir.
     * A 3ª, ou uma chamada direta sem contexto, encerra em ERRO.
     */
    private boolean ultimaTentativa() {
        if (!ThreadLocalJobContext.hasJobContext()) {
            return true;
        }
        return jobContext().amountOfFailures() >= 2;
    }

    /** Id, classe, status e code/type. A mensagem da exceção do provedor fica de fora. */
    private void registrar(boolean erro, ProcessarMensagemRequest pedido, DetalheDaFalha falha) {
        if (erro) {
            log.error("Falha ao ler a mensagem {}: {} status={} code={} type={}",
                    pedido.mensagemId(), falha.classe(), falha.statusHttp(), falha.codigo(), falha.tipo());
            return;
        }
        log.warn("Falha ao ler a mensagem {}: {} status={} code={} type={}",
                pedido.mensagemId(), falha.classe(), falha.statusHttp(), falha.codigo(), falha.tipo());
    }

    /** Transação curta: a conexão volta ao pool antes da chamada à IA. */
    private EntradaDaLeitura carregar(ProcessarMensagemRequest pedido) {
        return transacao().execute(status -> {
            MensagemEntity mensagem = mensagens.findByIdAndUsuarioId(pedido.mensagemId(), pedido.usuarioId())
                    .orElse(null);
            if (mensagem == null || !mensagem.estaEm(StatusMensagemEnum.PROCESSANDO)) {
                return null;
            }
            return entrada(mensagem, pedido.usuarioId());
        });
    }

    private void gravar(ProcessarMensagemRequest pedido, LeituraDaMensagem leitura) {
        transacao().executeWithoutResult(status -> {
            MensagemEntity mensagem = aindaProcessando(pedido);
            if (mensagem == null) {
                return;
            }
            BigDecimal valor = valorValido(leitura.valor());
            String descricao = cortar(leitura.descricao(), 140);
            if (valor == null && descricao == null) {
                recusar(mensagem, pedido.usuarioId(), ERRO_DE_LEITURA);
                return;
            }
            rascunhos.save(rascunho(mensagem, leitura, pedido.usuarioId(), valor, descricao));
            mensagem.marcarRascunho();
        });
    }

    private void finalizarComErro(ProcessarMensagemRequest pedido, String motivo) {
        transacao().executeWithoutResult(status -> {
            MensagemEntity mensagem = aindaProcessando(pedido);
            if (mensagem == null) {
                return;
            }
            recusar(mensagem, pedido.usuarioId(), motivo);
        });
    }

    private MensagemEntity aindaProcessando(ProcessarMensagemRequest pedido) {
        MensagemEntity mensagem = mensagens.findByIdAndUsuarioId(pedido.mensagemId(), pedido.usuarioId())
                .orElse(null);
        if (mensagem == null || !mensagem.estaEm(StatusMensagemEnum.PROCESSANDO)) {
            return null;
        }
        return mensagem;
    }

    private void recusar(MensagemEntity mensagem, Long usuarioId, String motivo) {
        mensagem.marcarErro(motivo);
        anexos.deleteByMensagemIdAndUsuarioId(mensagem.getId(), usuarioId);
    }

    private TransactionTemplate transacao() {
        return new TransactionTemplate(transacoes);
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
    private RascunhoEntity rascunho(MensagemEntity mensagem, LeituraDaMensagem leitura, Long usuarioId,
            BigDecimal valor, String descricao) {
        Instant agora = relogio.instant();
        Instant dataHora = leitura.dataHora() != null
                && leitura.dataHora().isAfter(agora.minus(JANELA_DE_DATA))
                && leitura.dataHora().isBefore(agora.plus(Duration.ofDays(1)))
                ? leitura.dataHora() : agora;

        var rascunho = new RascunhoEntity(mensagem, dataHora);
        rascunho.setTranscricao(cortar(leitura.transcricao(), 2000));
        rascunho.setValor(valor);
        rascunho.setDescricao(descricao);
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
        return valor.setScale(2, RoundingMode.HALF_UP);
    }

    private static BigDecimal confiancaValida(BigDecimal confianca) {
        if (confianca == null || confianca.signum() < 0 || confianca.compareTo(BigDecimal.ONE) > 0) {
            return null;
        }
        return confianca.setScale(2, RoundingMode.HALF_UP);
    }

    private static String cortar(String texto, int maximo) {
        if (texto == null || texto.isBlank()) {
            return null;
        }
        String limpo = texto.strip();
        return limpo.length() <= maximo ? limpo : limpo.substring(0, maximo);
    }
}
