package com.expensa.backend.mensagem;

/** PROCESSANDO → RASCUNHO → CONFIRMADA, ou PROCESSANDO → ERRO. */
public enum StatusMensagem {
    PROCESSANDO,
    RASCUNHO,
    CONFIRMADA,
    ERRO
}
