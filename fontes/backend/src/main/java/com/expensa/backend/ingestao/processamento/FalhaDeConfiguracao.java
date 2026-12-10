package com.expensa.backend.ingestao.processamento;

/** Chave, modelo ou conta da OpenAI: não adianta tentar de novo. */
class FalhaDeConfiguracao extends RuntimeException implements DetalheDaFalha {

    private final Integer statusHttp;
    private final String codigo;
    private final String tipo;
    private final String classe;

    FalhaDeConfiguracao(Integer statusHttp, String codigo, String tipo, Class<?> classe) {
        super("falha de configuracao");
        this.statusHttp = statusHttp;
        this.codigo = codigo;
        this.tipo = tipo;
        this.classe = classe.getSimpleName();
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
