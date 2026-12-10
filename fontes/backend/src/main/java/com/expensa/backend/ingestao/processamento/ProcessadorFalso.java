package com.expensa.backend.ingestao.processamento;

import com.expensa.backend.mensagem.enums.TipoMensagemEnum;
import com.expensa.backend.transacao.enums.FormaPagamentoEnum;
import java.math.BigDecimal;
import org.springframework.context.annotation.Profile;
import org.springframework.stereotype.Component;

/**
 * Fora do perfil {@code ia} (desenvolvimento e testes): devolve sempre o mesmo
 * gasto, para o fluxo de voz funcionar sem chave da OpenAI. Numa mensagem de
 * texto, a transcrição é o próprio texto.
 */
@Component
@Profile("!ia")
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
