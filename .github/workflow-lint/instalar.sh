#!/usr/bin/env bash
# Baixa actionlint e zizmor pinados por versão e confere o SHA-256 antes de instalar.
set -euo pipefail

dest="${1:-}"
if [[ -z "$dest" ]]; then
  echo "uso: instalar.sh <diretorio>" >&2
  exit 2
fi
mkdir -p "$dest"

actionlint_version="1.7.12"
zizmor_version="1.33.1"
os_name="$(uname -s)"
arch_name="$(uname -m)"

case "${os_name}-${arch_name}" in
  Linux-x86_64)
    actionlint_asset="actionlint_${actionlint_version}_linux_amd64.tar.gz"
    actionlint_sha="8aca8db96f1b94770f1b0d72b6dddcb1ebb8123cb3712530b08cc387b349a3d8"
    zizmor_asset="zizmor-x86_64-unknown-linux-gnu.tar.gz"
    zizmor_sha="3e6a301c7a820a2501915f5a9de8c0486da82bdec7965f068477538a98743d43"
    ;;
  Linux-aarch64)
    actionlint_asset="actionlint_${actionlint_version}_linux_arm64.tar.gz"
    actionlint_sha="325e971b6ba9bfa504672e29be93c24981eeb1c07576d730e9f7c8805afff0c6"
    zizmor_asset="zizmor-aarch64-unknown-linux-gnu.tar.gz"
    zizmor_sha="aa487c792a7cbbe86e4f8dccd3b66de33b3b51813c090aaa0842d7ea08a3fc35"
    ;;
  Darwin-arm64)
    actionlint_asset="actionlint_${actionlint_version}_darwin_arm64.tar.gz"
    actionlint_sha="aba9ced2dee8d27fecca3dc7feb1a7f9a52caefa1eb46f3271ea66b6e0e6953f"
    zizmor_asset="zizmor-aarch64-apple-darwin.tar.gz"
    zizmor_sha="68516d45723aac36e9c87c47d56e8418009fcb919c6ceb44514d85b9d0c1c011"
    ;;
  Darwin-x86_64)
    actionlint_asset="actionlint_${actionlint_version}_darwin_amd64.tar.gz"
    actionlint_sha="5b44c3bc2255115c9b69e30efc0fecdf498fdb63c5d58e17084fd5f16324c644"
    zizmor_asset="zizmor-x86_64-apple-darwin.tar.gz"
    zizmor_sha="8b609d38243c6dd6ddd29bf93d02d886eb507383fe4735b1cde73e66e4de4f29"
    ;;
  *)
    echo "plataforma sem binário pinado: ${os_name}-${arch_name}" >&2
    exit 1
    ;;
esac

tmpdir="$(mktemp -d)"
trap 'rm -rf "$tmpdir"' EXIT

verificar_sha() {
  local sha="$1"
  local file="$2"
  if command -v sha256sum >/dev/null 2>&1; then
    echo "${sha}  ${file}" | sha256sum -c -
  else
    echo "${sha}  ${file}" | shasum -a 256 -c -
  fi
}

baixar() {
  local url="$1"
  local sha="$2"
  local nome="$3"
  local arquivo="$tmpdir/${nome}.tar.gz"
  curl -fsSL -o "$arquivo" "$url"
  verificar_sha "$sha" "$arquivo"
  mkdir -p "$tmpdir/$nome"
  tar -xzf "$arquivo" -C "$tmpdir/$nome"
  local binario
  binario="$(find "$tmpdir/$nome" -type f -name "$nome" | head -n 1)"
  if [[ -z "$binario" ]]; then
    echo "binário ${nome} não encontrado no pacote" >&2
    exit 1
  fi
  install -m 0755 "$binario" "$dest/$nome"
}

baixar \
  "https://github.com/rhysd/actionlint/releases/download/v${actionlint_version}/${actionlint_asset}" \
  "$actionlint_sha" \
  "actionlint"

baixar \
  "https://github.com/zizmorcore/zizmor/releases/download/v${zizmor_version}/${zizmor_asset}" \
  "$zizmor_sha" \
  "zizmor"
