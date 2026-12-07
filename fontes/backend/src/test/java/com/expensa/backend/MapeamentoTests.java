package com.expensa.backend;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import com.expensa.backend.categoria.Categoria;
import com.expensa.backend.ingestao.Rascunho;
import com.expensa.backend.mensagem.Mensagem;
import com.expensa.backend.mensagem.StatusMensagem;
import com.expensa.backend.orcamento.Orcamento;
import com.expensa.backend.transacao.FormaPagamento;
import com.expensa.backend.transacao.Origem;
import com.expensa.backend.transacao.TipoTransacao;
import com.expensa.backend.transacao.Transacao;
import com.expensa.backend.usuario.NomeRole;
import com.expensa.backend.usuario.Plano;
import com.expensa.backend.usuario.Role;
import com.expensa.backend.usuario.Usuario;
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
                .createQuery("from Categoria c where c.usuarioId is null order by c.id", Categoria.class)
                .getResultList();

        assertThat(padrao).extracting(Categoria::getNome)
                .containsExactly("Alimentação", "Mercado", "Transporte", "Casa", "Saúde", "Outros");
        assertThat(padrao).allMatch(Categoria::isPadrao);
    }

    @Test
    void gravaELeOFluxoCompletoDeUmaMensagemDeAudio() {
        var ana = novoUsuario("Ana@Exemplo.com ");
        var pets = em.persist(new Categoria(ana.getId(), "Pets"));

        var mensagem = em.persist(Mensagem.deAudio(ana.getId(), 6));
        var rascunho = new Rascunho(mensagem, Instant.parse("2026-03-13T11:12:00Z"));
        rascunho.setValor(new BigDecimal("42.9"));
        rascunho.setCategoria(pets);
        rascunho.setConfianca(new BigDecimal("0.98"));
        em.persist(rascunho);
        mensagem.marcarRascunho();

        var transacao = em.persist(new Transacao(ana.getId(), mensagem, pets, TipoTransacao.DESPESA,
                rascunho.getValor(), "Pet shop", rascunho.getDataHora()));
        transacao.setFormaPagamento(FormaPagamento.PIX);
        mensagem.marcarConfirmada();

        var orcamento = em.persist(new Orcamento(ana.getId(), YearMonth.of(2026, 3), new BigDecimal("3000")));
        em.flush();
        em.clear();

        var usuarioLido = em.find(Usuario.class, ana.getId());
        assertThat(usuarioLido.getEmail()).isEqualTo("ana@exemplo.com");
        assertThat(usuarioLido.getPlano()).isEqualTo(Plano.FREE);
        assertThat(usuarioLido.getRole().getNome()).isEqualTo(NomeRole.USUARIO);
        assertThat(usuarioLido.getCriadoEm()).isNotNull();

        var lida = em.find(Transacao.class, transacao.getId());
        assertThat(lida.getValor()).isEqualByComparingTo("42.90").hasToString("42.90");
        assertThat(lida.getOrigem()).isEqualTo(Origem.AUDIO);
        assertThat(lida.getCategoria().getNome()).isEqualTo("Pets");
        assertThat(lida.getMensagem().getDuracaoAudioSegundos()).isEqualTo(6);
        assertThat(lida.getMensagem().getStatus()).isEqualTo(StatusMensagem.CONFIRMADA);
        assertThat(lida.getDataHora()).isEqualTo(Instant.parse("2026-03-13T11:12:00Z"));

        var rascunhoLido = em.find(Rascunho.class, rascunho.getId());
        assertThat(rascunhoLido.getUsuarioId()).isEqualTo(ana.getId());
        assertThat(rascunhoLido.getConfianca()).isEqualByComparingTo("0.98");

        assertThat(em.find(Orcamento.class, orcamento.getId()).getMes()).isEqualTo(YearMonth.of(2026, 3));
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
        em.persist(new Categoria(ana.getId(), "Pets"));
        em.persist(new Categoria(bia.getId(), "Pets"));
        em.flush();

        assertThatThrownBy(() -> {
            em.persist(new Categoria(ana.getId(), "pets"));
            em.flush();
        }).isInstanceOf(PersistenceException.class);
    }

    @Test
    void rascunhoNaoApontaParaMensagemDeOutroUsuario() {
        var ana = novoUsuario("ana@exemplo.com");
        var bia = novoUsuario("bia@exemplo.com");
        var mensagemDaAna = em.persistAndFlush(Mensagem.deTexto(ana.getId(), "Comi um hambúrguer de 40 reais"));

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
        var categoriaDaBia = em.persist(new Categoria(bia.getId(), "Viagem"));
        var mensagemDaBia = em.persistAndFlush(Mensagem.deTexto(bia.getId(), "Uber de 20 reais"));
        var alimentacao = em.find(Categoria.class, 1L);

        assertThatThrownBy(() -> new Transacao(ana.getId(), null, categoriaDaBia, TipoTransacao.DESPESA,
                BigDecimal.TEN, "Mercado", Instant.now()))
                .isInstanceOf(IllegalArgumentException.class);
        assertThatThrownBy(() -> new Transacao(ana.getId(), mensagemDaBia, alimentacao, TipoTransacao.DESPESA,
                BigDecimal.TEN, "Uber", Instant.now()))
                .isInstanceOf(IllegalArgumentException.class);

        // Categoria padrão serve para qualquer um, e lançamento sem mensagem é manual.
        var manual = new Transacao(ana.getId(), null, alimentacao, TipoTransacao.DESPESA,
                BigDecimal.TEN, "Padaria", Instant.now());
        assertThat(manual.getOrigem()).isEqualTo(Origem.MANUAL);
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

    private Usuario novoUsuario(String email) {
        var role = em.getEntityManager()
                .createQuery("from Role r where r.nome = :nome", Role.class)
                .setParameter("nome", NomeRole.USUARIO)
                .getSingleResult();
        return em.persistAndFlush(new Usuario(role, "Teste", email, "{bcrypt}hash-de-teste"));
    }
}
