package com.expensa.backend.usuario;

import com.expensa.backend.usuario.enums.PlanoEnum;
import com.expensa.backend.usuario.enums.StatusUsuarioEnum;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.PrePersist;
import jakarta.persistence.Table;
import java.time.Duration;
import java.time.Instant;
import java.util.Locale;
import java.util.Objects;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/** Cliente do Expensa. O id dele é o usuario_id de todas as tabelas do cliente. */
@Entity
@Table(name = "usuario")
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class UsuarioEntity {

    /** Logins errados seguidos que bloqueiam a conta. */
    public static final int MAXIMO_DE_TENTATIVAS = 5;

    /** Quanto tempo a conta fica bloqueada depois de {@link #MAXIMO_DE_TENTATIVAS} erros. */
    public static final Duration TEMPO_DE_BLOQUEIO = Duration.ofMinutes(15);

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Setter
    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "role_id", nullable = false)
    private RoleEntity role;

    @Setter
    @Column(nullable = false, length = 100)
    private String nome;

    /** Sempre em minúsculas (ver {@link #normalizarEmail}). */
    @Column(nullable = false, length = 254)
    private String email;

    @Setter
    @Column(name = "senha_hash", nullable = false)
    private String senhaHash;

    @Setter
    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 10)
    private PlanoEnum plano;

    @Setter
    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 10)
    private StatusUsuarioEnum status;

    /** Logins errados seguidos desde o último bloqueio ou acerto. */
    @Column(name = "tentativas_falhas", nullable = false)
    private int tentativasFalhas;

    @Column(name = "bloqueado_ate")
    private Instant bloqueadoAte;

    @Column(name = "criado_em", nullable = false, updatable = false)
    private Instant criadoEm;

    /** Conta nova: plano FREE e status ATIVO, como no cadastro (ARCHITECTURE.md, seção 5). */
    public UsuarioEntity(RoleEntity role, String nome, String email, String senhaHash) {
        this.role = Objects.requireNonNull(role);
        this.nome = Objects.requireNonNull(nome);
        this.email = normalizarEmail(email);
        this.senhaHash = Objects.requireNonNull(senhaHash);
        this.plano = PlanoEnum.FREE;
        this.status = StatusUsuarioEnum.ATIVO;
    }

    public void setEmail(String email) {
        this.email = normalizarEmail(email);
    }

    /** Use também ao buscar por e-mail, para "Ana@x.com" achar "ana@x.com". */
    public static String normalizarEmail(String email) {
        return Objects.requireNonNull(email).trim().toLowerCase(Locale.ROOT);
    }

    public boolean estaBloqueado(Instant agora) {
        return bloqueadoAte != null && bloqueadoAte.isAfter(agora);
    }

    /** Minutos até o desbloqueio, arredondados para cima (pelo menos 1). */
    public long minutosAteDesbloquear(Instant agora) {
        if (!estaBloqueado(agora)) {
            return 0;
        }
        long segundos = Duration.between(agora, bloqueadoAte).toSeconds();
        return Math.max(1, (segundos + 59) / 60);
    }

    /**
     * Login com senha errada. Na {@link #MAXIMO_DE_TENTATIVAS}ª seguida, bloqueia a
     * conta por {@link #TEMPO_DE_BLOQUEIO} e zera o contador.
     */
    public void registrarFalha(Instant agora) {
        tentativasFalhas++;
        if (tentativasFalhas >= MAXIMO_DE_TENTATIVAS) {
            bloqueadoAte = agora.plus(TEMPO_DE_BLOQUEIO);
            tentativasFalhas = 0;
        }
    }

    /** Login certo: zera o contador e qualquer bloqueio vencido. */
    public void registrarSucesso() {
        tentativasFalhas = 0;
        bloqueadoAte = null;
    }

    public boolean estaAtivo() {
        return status == StatusUsuarioEnum.ATIVO;
    }

    @PrePersist
    void aoCriar() {
        criadoEm = Instant.now();
    }
}
