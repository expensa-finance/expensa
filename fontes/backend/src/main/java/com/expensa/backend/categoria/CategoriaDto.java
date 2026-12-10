package com.expensa.backend.categoria;

/** Como o {@code categoriaSchema} do front. {@code padrao} é true nas categorias de todos. */
public record CategoriaDto(Long id, String nome, boolean padrao) {

    static CategoriaDto de(CategoriaEntity categoria) {
        return new CategoriaDto(categoria.getId(), categoria.getNome(), categoria.isPadrao());
    }
}
