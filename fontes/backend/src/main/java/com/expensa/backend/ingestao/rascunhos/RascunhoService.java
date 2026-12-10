package com.expensa.backend.ingestao.rascunhos;

import com.expensa.backend.categoria.CategoriaRepository;
import com.expensa.backend.comum.erro.excecoes.ConflitoException;
import com.expensa.backend.comum.erro.excecoes.EntradaInvalidaException;
import com.expensa.backend.comum.erro.excecoes.RecursoNaoEncontradoException;
import com.expensa.backend.ingestao.RascunhoEntity;
import com.expensa.backend.ingestao.RascunhoRepository;
import com.expensa.backend.mensagem.AnexoRepository;
import com.expensa.backend.mensagem.MensagemEntity;
import com.expensa.backend.mensagem.MensagemRepository;
import com.expensa.backend.mensagem.enums.StatusMensagemEnum;
import com.expensa.backend.transacao.TransacaoDto;
import com.expensa.backend.transacao.TransacaoEntity;
import com.expensa.backend.transacao.TransacaoRepository;
import com.expensa.backend.transacao.enums.TipoTransacaoEnum;
import java.util.Map;
import lombok.RequiredArgsConstructor;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * O usuário confirma o rascunho (vira lançamento) ou o descarta. A IA nunca grava
 * lançamento sozinha: só esta confirmação cria a {@code transacao}.
 */
@Service
@RequiredArgsConstructor
public class RascunhoService {

    static final String NAO_ENCONTRADO = "Rascunho não encontrado.";

    private final RascunhoRepository rascunhos;
    private final MensagemRepository mensagens;
    private final AnexoRepository anexos;
    private final CategoriaRepository categorias;
    private final TransacaoRepository transacoes;

    /**
     * Cria o lançamento com o que o usuário revisou, marca a mensagem como
     * {@code CONFIRMADA} e apaga o rascunho e o áudio. Confirmar de novo responde
     * 404, porque o rascunho não existe mais.
     */
    @Transactional
    public TransacaoDto confirmar(Long usuarioId, Long rascunhoId, ConfirmarRascunhoDto dados) {
        RascunhoEntity rascunho = rascunhoDoUsuario(usuarioId, rascunhoId);
        MensagemEntity mensagem = rascunho.getMensagem();
        if (!mensagem.estaEm(StatusMensagemEnum.RASCUNHO)) {
            throw new RecursoNaoEncontradoException(NAO_ENCONTRADO);
        }
        var categoria = categorias.findUsavel(dados.categoriaId(), usuarioId)
                .orElseThrow(() -> new EntradaInvalidaException(Map.of("categoriaId", "Categoria não encontrada.")));

        var transacao = new TransacaoEntity(usuarioId, mensagem, categoria, TipoTransacaoEnum.DESPESA,
                dados.valor(), dados.descricao().strip(), dados.dataHora().toInstant());
        transacao.setFormaPagamento(dados.formaPagamento());
        transacao.setConta(dados.conta() == null || dados.conta().isBlank() ? null : dados.conta().strip());
        mensagem.marcarConfirmada();
        try {
            transacoes.saveAndFlush(transacao);
        } catch (DataIntegrityViolationException ex) {
            // Duas confirmações ao mesmo tempo: a unique de transacao.mensagem_id decide.
            throw new ConflitoException("Este rascunho já foi confirmado.");
        }
        rascunhos.delete(rascunho);
        anexos.deleteByMensagemIdAndUsuarioId(mensagem.getId(), usuarioId);
        return TransacaoDto.de(transacao);
    }

    /** Apaga o rascunho, a mensagem e o áudio. */
    @Transactional
    public void descartar(Long usuarioId, Long rascunhoId) {
        RascunhoEntity rascunho = rascunhoDoUsuario(usuarioId, rascunhoId);
        MensagemEntity mensagem = rascunho.getMensagem();
        rascunhos.delete(rascunho);
        rascunhos.flush();
        // O anexo sai junto (on delete cascade na migration V9).
        mensagens.delete(mensagem);
    }

    private RascunhoEntity rascunhoDoUsuario(Long usuarioId, Long rascunhoId) {
        return rascunhos.findByIdAndUsuarioId(rascunhoId, usuarioId)
                .orElseThrow(() -> new RecursoNaoEncontradoException(NAO_ENCONTRADO));
    }
}
