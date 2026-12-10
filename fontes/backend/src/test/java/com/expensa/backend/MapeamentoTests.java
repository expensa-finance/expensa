package com.expensa.backend;

import com.expensa.backend.categoria.CategoriaEntity;
import com.expensa.backend.ingestao.RascunhoEntity;
import com.expensa.backend.mensagem.MensagemEntity;
import com.expensa.backend.mensagem.enums.StatusMensagemEnum;
import com.expensa.backend.orcamento.OrcamentoEntity;
import com.expensa.backend.transacao.TransacaoEntity;
import com.expensa.backend.transacao.enums.FormaPagamentoEnum;
import com.expensa.backend.transacao.enums.OrigemEnum;
import com.expensa.backend.transacao.enums.TipoTransacaoEnum;
import com.expensa.backend.usuario.RoleEntity;
import com.expensa.backend.usuario.UsuarioEntity;
import com.expensa.backend.usuario.enums.NomeRoleEnum;
import com.expensa.backend.usuario.enums.PlanoEnum;
import jakarta.persistence.PersistenceException;
import java.math.BigDecimal;
import java.time.Instant;
import java.time.YearMonth;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.data.jpa.test.autoconfigure.DataJpaTest;
import org.springframework.boot.jdbc.test.autoconfigure.AutoConfigureTestDatabase;
import org.springframework.boot.jpa.test.autoconfigure.TestEntityManager;
import org.springframework.context.annotation.Import;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

/**
 * Sobe o Postgres, roda as migrations e deixa o Hibernate validar as entidades contra o
 * schema (ddl-auto=validate). Depois confere as regras que o banco garante sozinho.
 */
@DataJpaTest
@AutoConfigureTestDatabase(replace = AutoConfigureTestDatabase.Replace.NONE)
@Import(TestcontainersConfiguration.class)
class MapeamentoTests {

    @Autowired
    private TestEntityManager em;

    @Test
    void categoriasPadraoVemDaMigrationNaOrdemDosMocks() {
        var padrao = em.getEntityManager()
                .createQuery("from CategoriaEntity c where c.usuarioId is null order by c.id", CategoriaEntity.class)
                .getResultList();

        assertThat(padrao).extracting(CategoriaEntity::getNome)
                .containsExactly("Alimentação", "Mercado", "Transporte", "Casa", "Saúde", "Outros");
        assertThat(padrao).allMatch(CategoriaEntity::isPadrao);
    }

    @Test
    void gravaELeOFluxoCompletoDeUmaMensagemDeAudio() {
        var ana = novoUsuario("Ana@Exemplo.com ");
        var pets = em.persist(new CategoriaEntity(ana.getId(), "Pets"));

        var mensagem = em.persist(MensagemEntity.deAudio(ana.getId(), 6));
        var rascunho = new RascunhoEntity(mensagem, Instant.parse("2026-03-13T11:12:00Z"));
        rascunho.setValor(new BigDecimal("42.9"));
        rascunho.setCategoria(pets);
        rascunho.setConfianca(new BigDecimal("0.98"));
        em.persist(rascunho);
        mensagem.marcarRascunho();

        var transacao = em.persist(new TransacaoEntity(ana.getId(), mensagem, pets, TipoTransacaoEnum.DESPESA,
                rascunho.getValor(), "Pet shop", rascunho.getDataHora()));
        transacao.setFormaPagamento(FormaPagamentoEnum.PIX);
        mensagem.marcarConfirmada();

        var orcamento = em.persist(new OrcamentoEntity(ana.getId(), YearMonth.of(2026, 3), new BigDecimal("3000")));
        em.flush();
        em.clear();

        var usuarioLido = em.find(UsuarioEntity.class, ana.getId());
        assertThat(usuarioLido.getEmail()).isEqualTo("ana@exemplo.com");
        assertThat(usuarioLido.getPlano()).isEqualTo(PlanoEnum.FREE);
        assertThat(usuarioLido.getRole().getNome()).isEqualTo(NomeRoleEnum.USUARIO);
        assertThat(usuarioLido.getCriadoEm()).isNotNull();

        var lida = em.find(TransacaoEntity.class, transacao.getId());
        assertThat(lida.getValor()).isEqualByComparingTo("42.90").hasToString("42.90");
        assertThat(lida.getOrigem()).isEqualTo(OrigemEnum.AUDIO);
        assertThat(lida.getCategoria().getNome()).isEqualTo("Pets");
        assertThat(lida.getMensagem().getDuracaoAudioSegundos()).isEqualTo(6);
        assertThat(lida.getMensagem().getStatus()).isEqualTo(StatusMensagemEnum.CONFIRMADA);
        assertThat(lida.getDataHora()).isEqualTo(Instant.parse("2026-03-13T11:12:00Z"));

        var rascunhoLido = em.find(RascunhoEntity.class, rascunho.getId());
        assertThat(rascunhoLido.getUsuarioId()).isEqualTo(ana.getId());
        assertThat(rascunhoLido.getConfianca()).isEqualByComparingTo("0.98");

        assertThat(em.find(OrcamentoEntity.class, orcamento.getId()).getMes()).isEqualTo(YearMonth.of(2026, 3));
    }

    @Test
    void emailEUnicoSemDiferenciarMaiusculas() {
        novoUsuario("ana@exemplo.com");

        // Direto no SQL, para testar o índice e não a normalização da entidade.
        assertThatThrownBy(() -> em.getEntityManager().createNativeQuery("""
                insert into usuario (role_id, nome, email, senha_hash)
                select id, 'Outra Ana', 'ANA@exemplo.com', 'x' from role where nome = 'USUARIO'
                """).executeUpdate())
                .isInstanceOf(PersistenceException.class);
    }

    @Test
    void nomeDeCategoriaEUnicoPorUsuario() {
        var ana = novoUsuario("ana@exemplo.com");
        var bia = novoUsuario("bia@exemplo.com");
        em.persist(new CategoriaEntity(ana.getId(), "Pets"));
        em.persist(new CategoriaEntity(bia.getId(), "Pets"));
        em.flush();

        assertThatThrownBy(() -> {
            em.persist(new CategoriaEntity(ana.getId(), "pets"));
            em.flush();
        }).isInstanceOf(PersistenceException.class);
    }

    @Test
    void rascunhoNaoApontaParaMensagemDeOutroUsuario() {
        var ana = novoUsuario("ana@exemplo.com");
        var bia = novoUsuario("bia@exemplo.com");
        var mensagemDaAna = em.persistAndFlush(MensagemEntity.deTexto(ana.getId(), "Comi um hambúrguer de 40 reais"));

        assertThatThrownBy(() -> em.getEntityManager().createNativeQuery("""
                insert into rascunho (usuario_id, mensagem_id, data_hora) values (:bia, :mensagem, now())
                """)
                .setParameter("bia", bia.getId())
                .setParameter("mensagem", mensagemDaAna.getId())
                .executeUpdate())
                .isInstanceOf(PersistenceException.class);
    }

    @Test
    void transacaoRecusaCategoriaEMensagemDeOutroUsuario() {
        var ana = novoUsuario("ana@exemplo.com");
        var bia = novoUsuario("bia@exemplo.com");
        var categoriaDaBia = em.persist(new CategoriaEntity(bia.getId(), "Viagem"));
        var mensagemDaBia = em.persistAndFlush(MensagemEntity.deTexto(bia.getId(), "Uber de 20 reais"));
        var alimentacao = em.find(CategoriaEntity.class, 1L);

        assertThatThrownBy(() -> new TransacaoEntity(ana.getId(), null, categoriaDaBia, TipoTransacaoEnum.DESPESA,
                BigDecimal.TEN, "Mercado", Instant.now()))
                .isInstanceOf(IllegalArgumentException.class);
        assertThatThrownBy(() -> new TransacaoEntity(ana.getId(), mensagemDaBia, alimentacao, TipoTransacaoEnum.DESPESA,
                BigDecimal.TEN, "Uber", Instant.now()))
                .isInstanceOf(IllegalArgumentException.class);

        // Categoria padrão serve para qualquer um, e lançamento sem mensagem é manual.
        var manual = new TransacaoEntity(ana.getId(), null, alimentacao, TipoTransacaoEnum.DESPESA,
                BigDecimal.TEN, "Padaria", Instant.now());
        assertThat(manual.getOrigem()).isEqualTo(OrigemEnum.MANUAL);
    }

    @Test
    void bancoRecusaOrigemQueNaoBateComAMensagem() {
        var ana = novoUsuario("ana@exemplo.com");

        assertThatThrownBy(() -> em.getEntityManager().createNativeQuery("""
                insert into transacao (usuario_id, categoria_id, tipo, valor, descricao, data_hora, origem)
                values (:ana, 1, 'DESPESA', 10, 'Padaria', now(), 'AUDIO')
                """)
                .setParameter("ana", ana.getId())
                .executeUpdate())
                .isInstanceOf(PersistenceException.class);
    }

    private UsuarioEntity novoUsuario(String email) {
        var role = em.getEntityManager()
                .createQuery("from RoleEntity r where r.nome = :nome", RoleEntity.class)
                .setParameter("nome", NomeRoleEnum.USUARIO)
                .getSingleResult();
        return em.persistAndFlush(new UsuarioEntity(role, "Teste", email, "{bcrypt}hash-de-teste"));
    }
}
