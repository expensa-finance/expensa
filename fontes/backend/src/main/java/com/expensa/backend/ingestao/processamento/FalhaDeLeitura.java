package com.expensa.backend.ingestao.processamento;

/**
 * A leitura não deu um rascunho. O texto é o que o usuário vê; não carrega a
 * mensagem do provedor, o áudio nem a transcrição.
 */
class FalhaDeLeitura extends RuntimeException implements DetalheDaFalha {

    private final String textoParaUsuario;
    private final Integer statusHttp;
    private final String codigo;
    private final String tipo;
    private final String classe;

    FalhaDeLeitura(String textoParaUsuario) {
        this(textoParaUsuario, null, null, null, FalhaDeLeitura.class);
    }

    FalhaDeLeitura(String textoParaUsuario, Integer statusHttp, String codigo, String tipo, Class<?> classe) {
        super("falha de leitura");
        this.textoParaUsuario = textoParaUsuario;
        this.statusHttp = statusHttp;
        this.codigo = codigo;
        this.tipo = tipo;
        this.classe = classe.getSimpleName();
    }

    String textoParaUsuario() {
        return textoParaUsuario;
    }

    @Override
    public Integer statusHttp() {
        return statusHttp;
    }

    @Override
    public String codigo() {
        return codigo;
    }

    @Override
    public String tipo() {
        return tipo;
    }

    @Override
    public String classe() {
        return classe;
    }
}
