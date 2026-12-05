#!/usr/bin/env python3
"""Hook PreToolUse (Write): bloqueia a CRIACAO de arquivos novos em
fontes/frontend/src cujo nome ou pasta nao esteja em kebab-case, e subpastas
em src/pages. Editar arquivos que ja existem continua liberado, para permitir
a migracao dos nomes antigos.

Backend (Java) fica de fora de proposito: classe Java exige nome de arquivo
igual ao da classe (PascalCase).

Saida: exit 2 + mensagem no stderr bloqueia a chamada e a mensagem vai para o Claude.
"""
import json
import os
import re
import sys

KEBAB = re.compile(r"^[a-z0-9]+(-[a-z0-9]+)*$")


def problemas_de_nome(pastas: list[str], arquivo: str) -> list[str]:
    problemas = [f'pasta "{p}" nao esta em kebab-case' for p in pastas if not KEBAB.match(p)]

    if arquivo != ".gitkeep":
        # cada trecho separado por ponto precisa ser kebab: use-sessao.ts, env.d.ts, foo.test.tsx
        trechos = arquivo.split(".")
        if len(trechos) < 2 or not all(KEBAB.match(t) for t in trechos):
            problemas.append(f'arquivo "{arquivo}" nao esta em kebab-case')

    if len(pastas) > 1 and pastas[0] == "pages":
        problemas.append(
            "telas ficam direto em src/pages/, sem subpasta "
            f"(use src/pages/{os.path.splitext(arquivo)[0]}.tsx)"
        )
    return problemas


def caminho_novo_no_frontend(dados: dict) -> str | None:
    """Devolve o caminho relativo a src/ se for um Write que cria arquivo novo no frontend."""
    if dados.get("tool_name") != "Write":
        return None
    caminho = (dados.get("tool_input") or {}).get("file_path") or ""
    if not caminho:
        return None

    raiz = os.environ.get("CLAUDE_PROJECT_DIR") or dados.get("cwd") or os.getcwd()
    src = os.path.realpath(os.path.join(raiz, "fontes", "frontend", "src"))
    alvo = os.path.realpath(caminho if os.path.isabs(caminho) else os.path.join(raiz, caminho))

    dentro_do_src = os.path.commonpath([src, alvo]) == src
    if not dentro_do_src or os.path.exists(alvo):
        return None  # fora do frontend/src, ou edicao de arquivo existente (migracao gradual)
    return os.path.relpath(alvo, src)


def main() -> int:
    try:
        dados = json.load(sys.stdin)
    except json.JSONDecodeError:
        return 0  # entrada inesperada: nao atrapalha o trabalho

    relativo = caminho_novo_no_frontend(dados)
    if relativo is None:
        return 0

    partes = relativo.split(os.sep)
    problemas = problemas_de_nome(partes[:-1], partes[-1])
    if not problemas:
        return 0

    print(
        "BLOQUEADO pelo padrao do projeto (fontes/frontend/CLAUDE.md, secao 2):\n- "
        + "\n- ".join(problemas)
        + "\nUse kebab-case (ex.: app-shell.tsx, use-sessao.ts). "
        "O componente exportado continua em PascalCase. Veja a skill padroes-de-codigo.",
        file=sys.stderr,
    )
    return 2


if __name__ == "__main__":
    sys.exit(main())
