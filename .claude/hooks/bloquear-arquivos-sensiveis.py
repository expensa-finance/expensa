#!/usr/bin/env python3
"""Hook PreToolUse (Read, Write, Edit, Grep, Glob, Bash): protege
1. arquivos de segredo (.env, .env.local, .env.production...). Exemplos
   (.env.example e .env.exemple) continuam liberados;
2. o arquivo de design criptografado *.pen, que so pode ser acessado pelo MCP do Pencil.

Saida: exit 2 + mensagem no stderr bloqueia a chamada.
Limite conhecido: no Bash a checagem e por padrao de texto, nao e a prova de
comandos ofuscados. Serve para evitar acidentes, nao contra ma-fe.
"""
import json
import os
import re
import sys

ENV = re.compile(r"(^|/)\.env(\.[A-Za-z0-9_-]+)?$")
ENV_EXEMPLO = re.compile(r"(^|/)\.env\.(example|exemple|sample|template)$")
PEN = re.compile(r"\.pen$")

# comandos de shell que leem, copiam ou escrevem arquivos
CMD = r"(cat|bat|less|more|head|tail|grep|egrep|rg|sed|awk|cut|sort|strings|xxd|od|cp|mv|tee|source|vim|nano|code)"
BASH_ENV = re.compile(rf"\b{CMD}\b[^|;&\n]*?(^|[\s/\"'=])\.env(\.[A-Za-z0-9_-]+)?(?=$|[\s\"';&|)])")
BASH_ENV_REDIR = re.compile(r">>?\s*\S*\.env(\.[A-Za-z0-9_-]+)?(?=$|[\s\"';&|)])")
BASH_PEN = re.compile(rf"\b{CMD}\b[^|;&\n]*\.pen(?=$|[\s\"';&|)])")


def proibido_env(caminho: str) -> bool:
    c = caminho.replace("\\", "/")
    return bool(ENV.search(c)) and not ENV_EXEMPLO.search(c)


def main() -> int:
    try:
        dados = json.load(sys.stdin)
    except json.JSONDecodeError:
        return 0

    ferramenta = dados.get("tool_name", "")
    entrada = dados.get("tool_input") or {}

    if ferramenta == "Bash":
        cmd = entrada.get("command") or ""
        partes_exemplo = ENV_EXEMPLO.sub("", cmd.replace(".env.example", "").replace(".env.exemple", ""))
        if BASH_ENV.search(partes_exemplo) or BASH_ENV_REDIR.search(partes_exemplo):
            return bloquear("segredos: nao leia nem escreva .env pelo shell. Peca ao usuario para ajustar o valor e use o .env.example como referencia.")
        if BASH_PEN.search(cmd):
            return bloquear("o arquivo .pen e criptografado: use apenas o MCP do Pencil (mcp__pencil__*).")
        return 0

    caminhos = [entrada.get(k) for k in ("file_path", "path", "notebook_path") if entrada.get(k)]
    pattern = entrada.get("pattern") if ferramenta == "Glob" else None
    if pattern:
        caminhos.append(pattern)

    for c in caminhos:
        if proibido_env(c):
            return bloquear(f'"{c}" pode conter segredos. Nao leia nem altere .env; use o .env.example como referencia e peca ao usuario para ajustar o valor real.')
        if PEN.search(c):
            return bloquear(f'"{c}" e criptografado. Acesse so pelo MCP do Pencil (mcp__pencil__*), nunca com Read, Grep, Edit ou Write.')
    return 0


def bloquear(motivo: str) -> int:
    print(f"BLOQUEADO (arquivo sensivel): {motivo}", file=sys.stderr)
    return 2


if __name__ == "__main__":
    sys.exit(main())
