package com.expensa.backend.ingestao.processamento;

import com.expensa.backend.mensagem.enums.TipoMensagemEnum;
import com.expensa.backend.transacao.enums.FormaPagamentoEnum;
import java.math.BigDecimal;
import org.springframework.stereotype.Component;

/**
 * Provisório, até a IA (Fase 5): devolve sempre o mesmo gasto, para o front já
 * testar o fluxo de voz de ponta a ponta. Numa mensagem de texto, a transcrição é
 * o próprio texto.
 */
@Component
class ProcessadorFalso implements ProcessadorDeMensagem {

    @Override
    public LeituraDaMensagem ler(EntradaDaLeitura entrada) {
        Long mercado = entrada.categorias().stream()
                .filter(categoria -> categoria.nome().equals("Mercado"))
                .map(EntradaDaLeitura.CategoriaDisponivel::id)
                .findFirst().orElse(null);
        String transcricao = entrada.tipo() == TipoMensagemEnum.TEXTO
                ? entrada.texto()
                : "Gastei quarenta e dois e noventa no mercado, no pix.";
        return new LeituraDaMensagem(transcricao, new BigDecimal("42.90"), "Mercado", mercado,
                FormaPagamentoEnum.PIX, null, entrada.agora(), new BigDecimal("0.90"));
    }
}
