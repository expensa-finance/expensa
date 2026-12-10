package com.expensa.backend.ingestao.processamento;

/**
 * A leitura não deu um rascunho. O texto é o que o usuário vê; não carrega a
 * mensagem do provedor, o áudio nem a transcrição.
 */
class FalhaDeLeitura extends RuntimeException {

    private final String textoParaUsuario;

    FalhaDeLeitura(String textoParaUsuario) {
        super("falha de leitura");
        this.textoParaUsuario = textoParaUsuario;
    }

    String textoParaUsuario() {
        return textoParaUsuario;
    }
}
