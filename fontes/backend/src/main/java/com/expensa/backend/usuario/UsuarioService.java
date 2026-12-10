package com.expensa.backend.usuario;

import com.expensa.backend.comum.erro.excecoes.NaoAutenticadoException;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
public class UsuarioService {

    private final UsuarioRepository usuarios;

    /**
     * Dados de quem está logado, lidos do banco a cada chamada. Conta apagada ou
     * suspensa depois do login responde 401, e o front volta para a tela de entrar.
     */
    @Transactional(readOnly = true)
    public UsuarioDto buscarLogado(Long usuarioId) {
        return usuarios.findById(usuarioId)
                .filter(UsuarioEntity::estaAtivo)
                .map(UsuarioDto::de)
                .orElseThrow(NaoAutenticadoException::new);
    }
}
