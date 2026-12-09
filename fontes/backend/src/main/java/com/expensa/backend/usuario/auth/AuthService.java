package com.expensa.backend.usuario.auth;

import com.expensa.backend.comum.erro.excecoes.AcessoNegadoException;
import com.expensa.backend.comum.erro.excecoes.ConflitoException;
import com.expensa.backend.comum.erro.excecoes.NaoAutenticadoException;
import com.expensa.backend.comum.erro.excecoes.RegraDeNegocioException;
import com.expensa.backend.usuario.RoleEntity;
import com.expensa.backend.usuario.RoleRepository;
import com.expensa.backend.usuario.UsuarioDto;
import com.expensa.backend.usuario.UsuarioEntity;
import com.expensa.backend.usuario.UsuarioRepository;
import com.expensa.backend.usuario.enums.NomeRoleEnum;
import java.nio.charset.StandardCharsets;
import java.time.Clock;
import java.time.Instant;
import java.util.Map;
import java.util.Optional;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** Cadastro e conferência de senha. Quem abre a sessão é o {@code SessaoService}. */
@Service
public class AuthService {

    static final String CREDENCIAIS_INVALIDAS = "E-mail ou senha incorretos.";
    static final String EMAIL_JA_CADASTRADO = "Já existe uma conta com esse e-mail.";
    static final String CONTA_SUSPENSA = "Sua conta está suspensa. Fale com o suporte.";

    /** O bcrypt só considera os primeiros 72 bytes, e o Spring recusa senhas maiores. */
    private static final int MAXIMO_DE_BYTES_DA_SENHA = 72;

    private final UsuarioRepository usuarios;
    private final RoleRepository roles;
    private final PasswordEncoder codificador;
    private final Clock relogio;

    /**
     * Hash conferido quando o e-mail não existe, para a resposta demorar o mesmo que
     * uma senha errada e o tempo não revelar quais e-mails têm conta.
     */
    private final String hashFalso;

    public AuthService(UsuarioRepository usuarios, RoleRepository roles, PasswordEncoder codificador, Clock relogio) {
        this.usuarios = usuarios;
        this.roles = roles;
        this.codificador = codificador;
        this.relogio = relogio;
        this.hashFalso = codificador.encode("senha-que-nunca-confere");
    }

    @Transactional
    public UsuarioDto cadastrar(CadastroDto dados) {
        String email = UsuarioEntity.normalizarEmail(dados.email());
        if (tamanhoEmBytes(dados.senha()) > MAXIMO_DE_BYTES_DA_SENHA) {
            throw new RegraDeNegocioException("Confira os campos destacados.",
                    Map.of("senha", "Senha longa demais. Use menos caracteres especiais."));
        }
        if (usuarios.existsByEmail(email)) {
            throw emailJaCadastrado();
        }

        RoleEntity role = roles.findByNome(NomeRoleEnum.USUARIO)
                .orElseThrow(() -> new IllegalStateException("Role USUARIO ausente: confira a migration V1"));
        var usuario = new UsuarioEntity(role, dados.nome().strip(), email, codificador.encode(dados.senha()));
        try {
            usuarios.saveAndFlush(usuario);
        } catch (DataIntegrityViolationException ex) {
            // Dois cadastros com o mesmo e-mail ao mesmo tempo: a unique do banco decide.
            throw emailJaCadastrado();
        }
        return UsuarioDto.de(usuario);
    }

    /**
     * Confere e-mail e senha. Senha errada conta uma falha, e a 5ª seguida bloqueia a
     * conta por 15 minutos. O {@code noRollbackFor} mantém a falha gravada mesmo com
     * a exceção.
     */
    @Transactional(noRollbackFor = NaoAutenticadoException.class)
    public UsuarioDto autenticar(String email, String senha) {
        Instant agora = relogio.instant();
        Optional<UsuarioEntity> encontrado = usuarios.findByEmail(UsuarioEntity.normalizarEmail(email));
        if (encontrado.isEmpty()) {
            senhaConfere(senha, hashFalso);
            throw new NaoAutenticadoException(CREDENCIAIS_INVALIDAS);
        }

        UsuarioEntity usuario = encontrado.get();
        if (usuario.estaBloqueado(agora)) {
            throw new NaoAutenticadoException(mensagemDeBloqueio(usuario.minutosAteDesbloquear(agora)));
        }
        if (!senhaConfere(senha, usuario.getSenhaHash())) {
            usuario.registrarFalha(agora);
            throw new NaoAutenticadoException(CREDENCIAIS_INVALIDAS);
        }
        // Só depois da senha certa, para não revelar a situação de contas alheias.
        if (!usuario.estaAtivo()) {
            throw new AcessoNegadoException(CONTA_SUSPENSA);
        }

        usuario.registrarSucesso();
        return UsuarioDto.de(usuario);
    }

    private boolean senhaConfere(String senha, String hash) {
        if (tamanhoEmBytes(senha) > MAXIMO_DE_BYTES_DA_SENHA) {
            codificador.matches("", hash);
            return false;
        }
        return codificador.matches(senha, hash);
    }

    private static int tamanhoEmBytes(String senha) {
        return senha.getBytes(StandardCharsets.UTF_8).length;
    }

    private static ConflitoException emailJaCadastrado() {
        return new ConflitoException(EMAIL_JA_CADASTRADO, Map.of("email", "E-mail já cadastrado."));
    }

    static String mensagemDeBloqueio(long minutos) {
        return "Muitas tentativas. Tente de novo em " + minutos + (minutos == 1 ? " minuto." : " minutos.");
    }
}
