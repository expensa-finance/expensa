package com.expensa.backend.suporte;

import jakarta.servlet.http.Cookie;
import java.util.LinkedHashMap;
import java.util.Map;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.mock.web.MockHttpServletResponse;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.test.web.servlet.request.AbstractMockHttpServletRequestBuilder;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;

/**
 * Faz o papel do navegador nos testes: guarda os cookies que a API grava
 * ({@code SESSION} e {@code XSRF-TOKEN}) e os devolve nas próximas requisições,
 * mandando o token no header {@code X-XSRF-TOKEN}, como o axios do front.
 */
public class Navegador {

    private final MockMvc mvc;
    private final Map<String, String> cookies = new LinkedHashMap<>();
    private final Map<String, String> atributosDoUltimoSetCookie = new LinkedHashMap<>();

    public Navegador(MockMvc mvc) {
        this.mvc = mvc;
    }

    public ResultActions get(String url) throws Exception {
        return enviar(org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get(url));
    }

    public ResultActions postJson(String url, String json) throws Exception {
        return enviar(post(url).contentType(MediaType.APPLICATION_JSON).content(json));
    }

    public ResultActions putJson(String url, String json) throws Exception {
        return enviar(put(url).contentType(MediaType.APPLICATION_JSON).content(json));
    }

    public ResultActions delete(String url) throws Exception {
        return enviar(org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete(url));
    }

    /** Multipart, como o {@code FormData} do front: um arquivo e campos de texto. */
    public ResultActions enviarArquivo(String url, MockMultipartFile arquivo, Map<String, String> campos)
            throws Exception {
        var requisicao = multipart(url);
        if (arquivo != null) {
            requisicao.file(arquivo);
        }
        campos.forEach(requisicao::param);
        return enviar(requisicao);
    }

    /** PUT sem o header CSRF, para testar a proteção. */
    public ResultActions putJsonSemCsrf(String url, String json) throws Exception {
        return executar(put(url).contentType(MediaType.APPLICATION_JSON).content(json), false);
    }

    /** POST sem o header CSRF, para testar a proteção. */
    public ResultActions postJsonSemCsrf(String url, String json) throws Exception {
        return executar(post(url).contentType(MediaType.APPLICATION_JSON).content(json), false);
    }

    public String cookie(String nome) {
        return cookies.get(nome);
    }

    /** Atributos do último {@code Set-Cookie} recebido para esse nome (ex.: {@code Max-Age}). */
    public String setCookie(String nome) {
        return atributosDoUltimoSetCookie.get(nome);
    }

    private ResultActions enviar(AbstractMockHttpServletRequestBuilder<?> requisicao) throws Exception {
        return executar(requisicao, true);
    }

    private ResultActions executar(AbstractMockHttpServletRequestBuilder<?> requisicao, boolean comCsrf) throws Exception {
        if (!cookies.isEmpty()) {
            requisicao.cookie(cookies.entrySet().stream()
                    .map(c -> new Cookie(c.getKey(), c.getValue()))
                    .toArray(Cookie[]::new));
        }
        if (comCsrf && cookies.containsKey("XSRF-TOKEN")) {
            requisicao.header("X-XSRF-TOKEN", cookies.get("XSRF-TOKEN"));
        }
        ResultActions resultado = mvc.perform(requisicao);
        guardarCookies(resultado.andReturn().getResponse());
        return resultado;
    }

    private void guardarCookies(MockHttpServletResponse resposta) {
        for (String setCookie : resposta.getHeaders("Set-Cookie")) {
            String[] partes = setCookie.split(";");
            String[] nomeValor = partes[0].split("=", 2);
            String nome = nomeValor[0].trim();
            String valor = nomeValor.length > 1 ? nomeValor[1].trim() : "";
            atributosDoUltimoSetCookie.put(nome, setCookie);
            boolean apagado = valor.isEmpty() || setCookie.contains("Max-Age=0");
            if (apagado) {
                cookies.remove(nome);
            } else {
                cookies.put(nome, valor);
            }
        }
    }
}
