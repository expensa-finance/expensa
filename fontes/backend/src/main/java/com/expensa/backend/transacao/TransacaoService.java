package com.expensa.backend.transacao;

import com.expensa.backend.comum.erro.excecoes.RecursoNaoEncontradoException;
import com.expensa.backend.comum.tempo.FusoHorario;
import com.expensa.backend.comum.texto.TextoDeBusca;
import java.time.Clock;
import java.time.Instant;
import java.time.YearMonth;
import java.util.List;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
public class TransacaoService {

    private final TransacaoRepository transacoes;
    private final Clock relogio;

    /**
     * Lançamentos do mês (no fuso de Brasília), do mais recente para o mais antigo.
     *
     * @param mes nulo = mês atual
     * @param categoriaId nulo = todas
     * @param busca nulo ou vazio = sem busca. Acha pela descrição (sem diferenciar
     *     acento nem maiúscula) ou pelo valor ("24,90", "24.90", "R$ 24"), com as
     *     mesmas regras do {@code casaComBusca} do front
     */
    @Transactional(readOnly = true)
    public List<TransacaoDto> listar(Long usuarioId, YearMonth mes, Long categoriaId, String busca) {
        YearMonth periodo = mes != null ? mes : YearMonth.now(relogio.withZone(FusoHorario.BRASIL));
        Instant inicio = periodo.atDay(1).atStartOfDay(FusoHorario.BRASIL).toInstant();
        Instant fim = periodo.plusMonths(1).atDay(1).atStartOfDay(FusoHorario.BRASIL).toInstant();

        String termo = TextoDeBusca.normalizar(busca);
        String padraoDescricao = termo.isEmpty() ? null : contendo(termo);
        String padraoValor = termo.isEmpty() ? null : padraoDeValor(termo);

        return transacoes.findAllDoPeriodo(usuarioId, inicio, fim, categoriaId, padraoDescricao, padraoValor)
                .stream().map(TransacaoDto::de).toList();
    }

    /** O lançamento, se for do usuário. De outra pessoa responde 404, como se não existisse. */
    @Transactional(readOnly = true)
    public TransacaoDto buscar(Long usuarioId, Long id) {
        return transacoes.findByIdAndUsuarioId(id, usuarioId)
                .map(TransacaoDto::de)
                .orElseThrow(RecursoNaoEncontradoException::new);
    }

    /**
     * "R$ 24,90" vira "%24,90%". Com vírgula, o ponto é separador de milhar
     * ("1.842,60" vira "1842,60"); sem vírgula, o ponto é o decimal ("24.90" vira
     * "24,90"). Sem nenhum dígito, não há busca por valor.
     */
    static String padraoDeValor(String termo) {
        String semMoeda = termo.replace("r$", "").replaceAll("\\s", "");
        String numero = semMoeda.contains(",") ? semMoeda.replace(".", "") : semMoeda.replace(".", ",");
        return numero.chars().anyMatch(Character::isDigit) ? contendo(numero) : null;
    }

    private static String contendo(String termo) {
        return "%" + TextoDeBusca.escaparLike(termo) + "%";
    }
}
