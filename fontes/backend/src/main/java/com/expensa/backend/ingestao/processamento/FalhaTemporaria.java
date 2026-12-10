package com.expensa.backend.ingestao.processamento;

/** A OpenAI falhou por um motivo que pode passar: a fila tenta de novo. */
class FalhaTemporaria extends RuntimeException implements DetalheDaFalha {

    private final Integer statusHttp;
    private final String codigo;
    private final String tipo;
    private final String classe;

    FalhaTemporaria(Class<?> classe, Integer statusHttp, String codigo, String tipo) {
        super("falha temporaria");
        this.classe = classe.getSimpleName();
        this.statusHttp = statusHttp;
        this.codigo = codigo;
        this.tipo = tipo;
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
