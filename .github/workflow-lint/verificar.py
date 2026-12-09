#!/usr/bin/env python3
"""Reprova workflow inseguro ou inválido e prova isso com fixtures.

Critérios cobertos: action sem SHA de 40 caracteres, gatilho pull_request_target,
interpolação de github.event num run, erro de sintaxe, permissão de escrita e
checkout sem persist-credentials: false.
"""

from __future__ import annotations

import re
import shutil
import subprocess
import sys
from datetime import date, timedelta
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
WORKFLOWS = ROOT / ".github" / "workflows"
FIXTURES = Path(__file__).resolve().parent / "fixtures"

USES_RE = re.compile(r"uses:\s*['\"]?([^'\"#\s]+)")
WRITE_RE = re.compile(r"^\s*(contents|packages|id-token)\s*:\s*write\s*(?:#.*)?$")
SECURITY_EVENTS_RE = re.compile(r"^\s*security-events\s*:\s*write\s*(?:#.*)?$")
JOB_RE = re.compile(r"^  ([A-Za-z0-9_-]+):\s*(?:#.*)?$")
TRIGGER_KEY_RE = re.compile(r"^\s*(?:-\s*)?(pull_request_target|workflow_run)\s*:")
TRIGGER_ON_RE = re.compile(r"^on:\s*.*\b(pull_request_target|workflow_run)\b")
RUN_RE = re.compile(r"^(\s*)(?:-\s*)?run:\s*(.*)$")
EVENT_RE = re.compile(r"\$\{\{\s*github\.event\.")
SHA_RE = re.compile(r"^[0-9a-fA-F]{40}$")
IMAGE_RE = re.compile(r"^\s*image:\s*['\"]?([^'\"#\s]+)")
DIGEST_RE = re.compile(r"^.+@sha256:[0-9a-fA-F]{64}$")
BLOCK_SCALARS = {"|", ">", "|-", ">-", "|+", ">+"}
SARIF_JOBS = {"semgrep", "trivy"}


def violations(path: Path) -> list[str]:
    lines = path.read_text(encoding="utf-8").splitlines()
    found: list[str] = []
    found.extend(uses_violations(lines))
    found.extend(trigger_violations(lines))
    found.extend(injection_violations(lines))
    found.extend(permission_violations(lines))
    found.extend(checkout_violations(lines))
    found.extend(image_violations(lines))
    found.extend(push_violations(lines))
    found.extend(container_shell_violations(lines))
    if path.parent.name == "workflows" and path.name == "ci.yml":
        found.extend(ci_permissions(lines))
    return [f"{path}: {item}" for item in found]


def uses_violations(lines: list[str]) -> list[str]:
    found: list[str] = []
    for number, line in enumerate(lines, start=1):
        code = line.split("#", 1)[0]
        match = USES_RE.search(code)
        if not match:
            continue
        value = match.group(1).strip().strip("'\"")
        if value.startswith("./"):
            continue
        if value.startswith("docker://"):
            digest = value.rsplit("@", 1)[-1] if "@" in value else ""
            if not re.fullmatch(r"sha256:[0-9a-fA-F]{64}", digest):
                found.append(f"linha {number}: action Docker sem digest sha256")
            continue
        ref = value.rsplit("@", 1)[-1] if "@" in value else ""
        if not SHA_RE.fullmatch(ref):
            found.append(f"linha {number}: action de terceiro sem SHA de 40 caracteres")
    return found


def trigger_violations(lines: list[str]) -> list[str]:
    found: list[str] = []
    for number, line in enumerate(lines, start=1):
        code = line.split("#", 1)[0].rstrip()
        match = TRIGGER_KEY_RE.match(code) or TRIGGER_ON_RE.match(code)
        if match:
            found.append(f"linha {number}: gatilho {match.group(1)}")
    return found


def injection_violations(lines: list[str]) -> list[str]:
    found: list[str] = []
    index = 0
    while index < len(lines):
        match = RUN_RE.match(lines[index])
        if not match:
            index += 1
            continue
        indent = len(match.group(1))
        rest = match.group(2).strip()
        start = index + 1
        body_lines: list[str] = []
        if rest in BLOCK_SCALARS:
            index += 1
            while index < len(lines):
                nxt = lines[index]
                if nxt.strip() == "":
                    body_lines.append(nxt)
                    index += 1
                    continue
                if len(nxt) - len(nxt.lstrip(" ")) <= indent:
                    break
                body_lines.append(nxt)
                index += 1
        else:
            body_lines.append(rest)
            index += 1
        if EVENT_RE.search("\n".join(body_lines)):
            found.append(f"linha {start}: interpolação de github.event direto num run")
    return found


def permission_violations(lines: list[str]) -> list[str]:
    found: list[str] = []
    in_jobs = False
    job: str | None = None
    for number, line in enumerate(lines, start=1):
        if re.match(r"^jobs:\s*(?:#.*)?$", line):
            in_jobs = True
            job = None
            continue
        if in_jobs and line and not line.startswith(" ") and not line.startswith("#"):
            in_jobs = False
            job = None
        if in_jobs:
            job_match = JOB_RE.match(line)
            if job_match:
                job = job_match.group(1)
        write = WRITE_RE.match(line)
        if write:
            found.append(f"linha {number}: permissão {write.group(1)}: write")
        if SECURITY_EVENTS_RE.match(line) and job not in SARIF_JOBS:
            found.append(
                f"linha {number}: security-events: write só é permitido nos jobs semgrep e trivy"
            )
    return found


def step_indent(lines: list[str], index: int) -> int:
    line = lines[index]
    indent = len(line) - len(line.lstrip(" "))
    if line.lstrip(" ").startswith("- "):
        return indent
    for prev in range(index - 1, -1, -1):
        prev_line = lines[prev]
        if prev_line.strip() == "":
            continue
        prev_indent = len(prev_line) - len(prev_line.lstrip(" "))
        if prev_indent < indent and prev_line.lstrip(" ").startswith("- "):
            return prev_indent
    return indent


def checkout_violations(lines: list[str]) -> list[str]:
    found: list[str] = []
    for index, line in enumerate(lines):
        code = line.split("#", 1)[0]
        if "uses:" not in code or "actions/checkout@" not in code:
            continue
        boundary = step_indent(lines, index)
        block: list[str] = []
        for nxt in lines[index + 1 :]:
            if nxt.strip() == "" or nxt.lstrip().startswith("#"):
                continue
            if len(nxt) - len(nxt.lstrip(" ")) <= boundary:
                break
            block.append(nxt.split("#", 1)[0])
        if re.search(r"persist-credentials:\s*false\b", "\n".join(block)) is None:
            found.append(f"linha {index + 1}: actions/checkout sem persist-credentials: false")
    return found


def image_violations(lines: list[str]) -> list[str]:
    found: list[str] = []
    for number, line in enumerate(lines, start=1):
        code = line.split("#", 1)[0]
        match = IMAGE_RE.search(code)
        if not match:
            continue
        value = match.group(1).strip().strip("'\"")
        if DIGEST_RE.fullmatch(value) is None:
            found.append(f"linha {number}: imagem de container sem digest sha256")
    return found


BASH_ARRAY_RE = re.compile(r"^\s*[A-Za-z_][A-Za-z0-9_]*(?:\+)?=\(")


def container_shell_violations(lines: list[str]) -> list[str]:
    found: list[str] = []
    in_jobs = False
    job_start: int | None = None
    job_ranges: list[tuple[int, int]] = []
    for index, line in enumerate(lines):
        if re.match(r"^jobs:\s*(?:#.*)?$", line):
            in_jobs = True
            continue
        if in_jobs and line and not line.startswith(" ") and not line.startswith("#"):
            if job_start is not None:
                job_ranges.append((job_start, index))
            in_jobs = False
            job_start = None
        if in_jobs and JOB_RE.match(line):
            if job_start is not None:
                job_ranges.append((job_start, index))
            job_start = index
    if job_start is not None:
        job_ranges.append((job_start, len(lines)))

    for start, end in job_ranges:
        block = lines[start:end]
        if not any(re.match(r"^\s+container:\s*", line.split("#", 1)[0]) for line in block):
            continue
        steps_at = next(
            (i for i, line in enumerate(block) if re.match(r"^\s+steps:\s*$", line.split("#", 1)[0])),
            len(block),
        )
        job_shell_bash = any(
            re.search(r"\bshell:\s*bash\b", line.split("#", 1)[0]) for line in block[:steps_at]
        )
        index = 0
        while index < len(block):
            match = RUN_RE.match(block[index])
            if not match:
                index += 1
                continue
            indent = len(match.group(1))
            rest = match.group(2).strip()
            body_start = index
            body_lines: list[str] = []
            if rest in BLOCK_SCALARS:
                index += 1
                while index < len(block):
                    nxt = block[index]
                    if nxt.strip() == "":
                        body_lines.append(nxt)
                        index += 1
                        continue
                    if len(nxt) - len(nxt.lstrip(" ")) <= indent:
                        break
                    body_lines.append(nxt)
                    index += 1
            else:
                body_lines.append(rest)
                index += 1
            step_at = step_indent(block, body_start)
            step_lines = block[step_at:body_start]
            step_shell_bash = any(
                re.search(r"\bshell:\s*bash\b", line.split("#", 1)[0]) for line in step_lines
            )
            if job_shell_bash or step_shell_bash:
                continue
            if any(BASH_ARRAY_RE.search(line) for line in body_lines):
                found.append(
                    f"linha {start + body_start + 1}: array de bash num run de container"
                )
    return found


def push_violations(lines: list[str]) -> list[str]:
    found: list[str] = []
    for number, line in enumerate(lines, start=1):
        code = line.split("#", 1)[0]
        if re.search(r"(^|\s)docker\s+push\b", code):
            found.append(f"linha {number}: docker push")
    return found


def trivyignore_violations(text: str, today: date) -> list[str]:
    current: dict[str, object] | None = None
    entries: list[dict[str, object]] = []
    for number, line in enumerate(text.splitlines(), start=1):
        code = line.split("#", 1)[0].rstrip()
        if not code.strip():
            continue
        item = re.match(r"^\s*-\s+id:\s*\S+\s*$", code)
        if item:
            if current is not None:
                entries.append(current)
            current = {"line": number, "statement": "", "expired_at": ""}
            continue
        if current is None:
            continue
        statement = re.match(r"^\s+statement:\s*(.*?)\s*$", code)
        if statement:
            current["statement"] = statement.group(1).strip().strip("'\"")
            continue
        expired = re.match(r"^\s+expired_at:\s*(\d{4}-\d{2}-\d{2})\s*$", code)
        if expired:
            current["expired_at"] = expired.group(1)
    if current is not None:
        entries.append(current)

    limit = today + timedelta(days=90)
    found: list[str] = []
    for entry in entries:
        line_no = entry["line"]
        if not entry["statement"]:
            found.append(f"linha {line_no}: exceção sem statement")
        raw = str(entry["expired_at"])
        if not raw:
            found.append(f"linha {line_no}: exceção sem expired_at")
            continue
        if date.fromisoformat(raw) > limit:
            found.append(f"linha {line_no}: expired_at passa de 90 dias")
    return found


def ci_permissions(lines: list[str]) -> list[str]:
    head: list[str] = []
    for line in lines:
        if line.startswith("jobs:"):
            break
        head.append(line)
    text = "\n".join(head)
    if not re.search(r"^permissions:\s*$", text, re.M):
        return ["o workflow CI não declara permissions no topo"]
    if not re.search(r"^  contents:\s*read\s*(?:#.*)?$", text, re.M):
        return ["o workflow CI não declara permissions: contents: read no topo"]
    return []


def run(cmd: list[str]) -> subprocess.CompletedProcess[str]:
    return subprocess.run(cmd, check=False, capture_output=True, text=True)


def actionlint_cmd(directory: Path) -> list[str]:
    files = sorted(str(path) for path in directory.glob("*.yml"))
    cmd = ["actionlint", "-no-color"]
    if shutil.which("shellcheck") is None:
        cmd.append("-shellcheck=")
    cmd.extend(files)
    return cmd


def assert_clean(directory: Path) -> list[str]:
    errors: list[str] = []
    for path in sorted(directory.glob("*.yml")):
        errors.extend(violations(path))
    lint = run(actionlint_cmd(directory))
    if lint.returncode != 0:
        errors.append(f"actionlint {directory}:\n{lint.stdout}{lint.stderr}")
    for path in sorted(directory.glob("*.yml")):
        audit = run(["zizmor", "--offline", "--format", "plain", str(path)])
        if audit.returncode != 0:
            errors.append(f"zizmor {path}:\n{audit.stdout}{audit.stderr}")
    return errors


def assert_policy_messages(directory: Path, expected: list[str]) -> list[str]:
    text = "\n".join(
        item for path in sorted(directory.glob("*.yml")) for item in violations(path)
    )
    missing = [item for item in expected if item not in text]
    if missing:
        return [f"{directory.name}: faltou no diagnóstico: {missing}\n{text}"]
    return []


def main() -> int:
    for tool in ("actionlint", "zizmor"):
        if shutil.which(tool) is None:
            print(f"ferramenta ausente no PATH: {tool}", file=sys.stderr)
            return 1

    errors: list[str] = []
    errors.extend(assert_clean(WORKFLOWS))
    errors.extend(assert_clean(FIXTURES / "pin-valido"))
    errors.extend(
        assert_policy_messages(FIXTURES / "sem-sha", ["sem SHA de 40 caracteres"])
    )
    errors.extend(
        assert_policy_messages(FIXTURES / "pull-request-target", ["pull_request_target"])
    )
    errors.extend(assert_policy_messages(FIXTURES / "workflow-run", ["workflow_run"]))
    errors.extend(
        assert_policy_messages(FIXTURES / "injecao-github-event", ["github.event"])
    )
    errors.extend(
        assert_policy_messages(
            FIXTURES / "checkout-com-credencial",
            ["persist-credentials: false"],
        )
    )
    errors.extend(
        assert_policy_messages(
            FIXTURES / "permissao-de-escrita",
            ["contents: write", "packages: write", "id-token: write"],
        )
    )
    errors.extend(
        assert_policy_messages(
            FIXTURES / "security-events-indevido",
            ["security-events: write"],
        )
    )
    errors.extend(
        assert_policy_messages(
            FIXTURES / "imagem-sem-digest",
            ["sem digest sha256"],
        )
    )
    errors.extend(assert_policy_messages(FIXTURES / "docker-push", ["docker push"]))
    errors.extend(
        assert_policy_messages(
            FIXTURES / "container-array-bash",
            ["array de bash num run de container"],
        )
    )

    ignore = ROOT / ".trivyignore.yaml"
    if not ignore.is_file():
        errors.append("falta .trivyignore.yaml na raiz")
    else:
        errors.extend(
            f"{ignore}: {item}"
            for item in trivyignore_violations(ignore.read_text(encoding="utf-8"), date.today())
        )
    ignore_fixtures = FIXTURES / "trivyignore"
    today = date.today()
    for name, expected in (
        ("valido.yaml", []),
        ("expirado.yaml", []),
        ("incompleto.yaml", ["exceção sem statement", "exceção sem expired_at"]),
        ("prazo-longo.yaml", ["expired_at passa de 90 dias"]),
    ):
        found = trivyignore_violations(
            (ignore_fixtures / name).read_text(encoding="utf-8"), today
        )
        missing = [item for item in expected if not any(item in got for got in found)]
        unexpected = found if not expected else []
        if missing or unexpected:
            errors.append(f"trivyignore/{name}: esperado {expected}, veio {found}")

    syntax = run(actionlint_cmd(FIXTURES / "sintaxe-invalida"))
    if syntax.returncode == 0:
        errors.append("sintaxe-invalida: actionlint aceitou um workflow com erro de sintaxe")

    if errors:
        print("\n".join(errors), file=sys.stderr)
        return 1
    print("workflow-lint ok")
    return 0


if __name__ == "__main__":
    sys.exit(main())
