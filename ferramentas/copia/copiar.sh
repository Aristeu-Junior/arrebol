#!/usr/bin/env bash
# Cópia de segurança do banco: copia, criptografa e prova que dá para restaurar.
# Uso: DATABASE_URL=... SENHA_DA_COPIA=... ferramentas/copia/copiar.sh pasta-de-saida
set -euo pipefail
: "${DATABASE_URL:?}" "${SENHA_DA_COPIA:?}"
saida=$1
aqui=$(cd "$(dirname "$0")" && pwd)
mkdir -p "$saida"
rascunho=$(mktemp -d)
trap 'rm -rf "$rascunho"' EXIT

# O endereço com "-pooler" do Neon não aceita pg_dump; o direto é o mesmo sem esse pedaço.
pg_dump --schema=arrebol --no-owner --no-privileges --format=custom --file="$rascunho/banco.dump" "${DATABASE_URL/-pooler./.}"

arquivo="$saida/arrebol-$(date -u +%Y-%m-%d).dump.gpg"
gpg --batch --yes --quiet --symmetric --cipher-algo AES256 --pinentry-mode loopback --passphrase-fd 3 \
  --output "$arquivo" "$rascunho/banco.dump" 3<<<"$SENHA_DA_COPIA"

"$aqui/conferir.sh" "$arquivo"
