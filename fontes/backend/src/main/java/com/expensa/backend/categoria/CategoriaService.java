package com.expensa.backend.categoria;

import java.util.List;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
public class CategoriaService {

    private final CategoriaRepository categorias;

    @Transactional(readOnly = true)
    public List<CategoriaDto> listar(Long usuarioId) {
        return categorias.findDisponiveisPara(usuarioId).stream().map(CategoriaDto::de).toList();
    }
}
