package com.expensa.backend.orcamento;

import com.expensa.backend.categoria.CategoriaEntity;
import com.expensa.backend.categoria.CategoriaRepository;
import com.expensa.backend.comum.erro.excecoes.EntradaInvalidaException;
import java.time.YearMonth;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Metas de gastos por mês: uma global (opcional) e uma por categoria (opcionais,
 * independentes da global). Cada mês tem as próprias metas, sem herdar do anterior.
 */
@Service
@RequiredArgsConstructor
public class OrcamentoService {

    private final OrcamentoRepository orcamentos;
    private final OrcamentoCategoriaRepository metasPorCategoria;
    private final CategoriaRepository categorias;

    @Transactional(readOnly = true)
    public OrcamentoDto buscar(Long usuarioId, YearMonth mes) {
        return montar(usuarioId, mes);
    }

    /**
     * Substitui as metas do mês pelas do corpo, numa transação só: ou tudo é
     * gravado, ou nada muda.
     */
    @Transactional
    public OrcamentoDto salvar(Long usuarioId, YearMonth mes, SalvarOrcamentoDto dados) {
        List<CategoriaEntity> categoriasDasMetas = conferirCategorias(usuarioId, dados.categorias());

        Optional<OrcamentoEntity> global = orcamentos.findByUsuarioIdAndMes(usuarioId, mes);
        if (dados.limite() == null) {
            global.ifPresent(orcamentos::delete);
        } else if (global.isPresent()) {
            global.get().setLimite(dados.limite());
        } else {
            orcamentos.save(new OrcamentoEntity(usuarioId, mes, dados.limite()));
        }

        metasPorCategoria.deleteAllByUsuarioIdAndMes(usuarioId, mes);
        for (int i = 0; i < categoriasDasMetas.size(); i++) {
            metasPorCategoria.save(new OrcamentoCategoriaEntity(
                    usuarioId, mes, categoriasDasMetas.get(i), dados.categorias().get(i).limite()));
        }
        orcamentos.flush();

        return montar(usuarioId, mes);
    }

    /**
     * Cada categoria precisa existir e ser padrão ou do usuário, e aparecer uma vez
     * só. Os erros apontam o item ({@code categorias.2.categoriaId}), no formato de
     * caminho do Zod que o front usa.
     */
    private List<CategoriaEntity> conferirCategorias(
            Long usuarioId, List<SalvarOrcamentoDto.LimiteDeCategoriaDto> itens) {
        Map<String, String> erros = new LinkedHashMap<>();
        List<CategoriaEntity> encontradas = new ArrayList<>();
        Set<Long> vistas = new HashSet<>();
        for (int i = 0; i < itens.size(); i++) {
            Long categoriaId = itens.get(i).categoriaId();
            String campo = "categorias." + i + ".categoriaId";
            if (!vistas.add(categoriaId)) {
                erros.put(campo, "Categoria repetida.");
                continue;
            }
            categorias.findUsavel(categoriaId, usuarioId).ifPresentOrElse(
                    encontradas::add,
                    () -> erros.put(campo, "Categoria não encontrada."));
        }
        if (!erros.isEmpty()) {
            throw new EntradaInvalidaException(erros);
        }
        return encontradas;
    }

    private OrcamentoDto montar(Long usuarioId, YearMonth mes) {
        var limite = orcamentos.findByUsuarioIdAndMes(usuarioId, mes).map(OrcamentoEntity::getLimite).orElse(null);
        var porCategoria = metasPorCategoria.findAllByUsuarioIdAndMes(usuarioId, mes).stream()
                .map(meta -> new OrcamentoDto.LimiteDeCategoria(meta.getCategoria().getId(), meta.getLimite()))
                .toList();
        return new OrcamentoDto(mes.toString(), limite, porCategoria);
    }
}
