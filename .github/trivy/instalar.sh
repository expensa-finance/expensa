#!/usr/bin/env bash
# Baixa o Trivy 0.77.0 e confere o SHA-256 antes de instalar.
set -euo pipefail

dest="${1:-}"
if [[ -z "$dest" ]]; then
  echo "uso: instalar.sh <diretorio>" >&2
  exit 2
fi
mkdir -p "$dest"

version="0.77.0"
os_name="$(uname -s)"
arch_name="$(uname -m)"

case "${os_name}-${arch_name}" in
  Linux-x86_64)
    asset="trivy_${version}_Linux-64bit.tar.gz"
    sha="c9504e6ff8184b91e8e7266c84ad8538f76347f1e5488e07cb083855883cd9a6"
    ;;
  Linux-aarch64)
    asset="trivy_${version}_Linux-ARM64.tar.gz"
    sha="fd74c0251b136a68532f1cdbe38c3a52c2da1b4f11b0b81f643babfbc36ca595"
    ;;
  Darwin-arm64)
    asset="trivy_${version}_macOS-ARM64.tar.gz"
    sha="83a0ed9b360e31c07b9bdfed3dadea01136f83fbe3b7f6f57112b2aa033783c5"
    ;;
  Darwin-x86_64)
    asset="trivy_${version}_macOS-64bit.tar.gz"
    sha="80418b41b3371b2013a28d438f6051e0d430ba6619a71efb4bcb423b367fdfd7"
    ;;
  *)
    echo "plataforma sem binário pinado: ${os_name}-${arch_name}" >&2
    exit 1
    ;;
esac

tmpdir="$(mktemp -d)"
trap 'rm -rf "$tmpdir"' EXIT
arquivo="$tmpdir/trivy.tar.gz"
curl -fsSL -o "$arquivo" "https://github.com/aquasecurity/trivy/releases/download/v${version}/${asset}"
if command -v sha256sum >/dev/null 2>&1; then
  echo "${sha}  ${arquivo}" | sha256sum -c -
else
  echo "${sha}  ${arquivo}" | shasum -a 256 -c -
fi
tar -xzf "$arquivo" -C "$tmpdir"
binario="$(find "$tmpdir" -type f -name trivy | head -n 1)"
if [[ -z "$binario" ]]; then
  echo "binário trivy não encontrado no pacote" >&2
  exit 1
fi
install -m 0755 "$binario" "$dest/trivy"
