#!/usr/bin/env bash
# Abre uma cópia num banco temporário, vazio, e conta o que voltou.
# Uso: SENHA_DA_COPIA=... ferramentas/copia/conferir.sh arrebol-2026-12-31.dump.gpg
set -euo pipefail
: "${SENHA_DA_COPIA:?}"
arquivo=$1
rascunho=$(mktemp -d)
como=()
# O Postgres se recusa a rodar como root.
if [ "$(id -u)" = 0 ]; then
  chown postgres "$rascunho"
  como=(runuser -u postgres --)
fi
trap '"${como[@]}" pg_ctl -D "$rascunho/d" -m immediate stop >/dev/null 2>&1 || true; rm -rf "$rascunho"' EXIT

"${como[@]}" initdb -D "$rascunho/d" -A trust -U postgres >/dev/null
"${como[@]}" pg_ctl -D "$rascunho/d" -w -o "-k $rascunho -c listen_addresses=''" -l "$rascunho/registro" start >/dev/null
banco=(-h "$rascunho" -U postgres -d postgres)

gpg --batch --quiet --decrypt --pinentry-mode loopback --passphrase-fd 3 "$arquivo" 3<<<"$SENHA_DA_COPIA" |
  "${como[@]}" pg_restore "${banco[@]}" --no-owner --exit-on-error
contas=$("${como[@]}" psql "${banco[@]}" -Atc "select count(*) from arrebol.contas")
personagens=$("${como[@]}" psql "${banco[@]}" -Atc "select count(*) from arrebol.personagens")
echo "Cópia conferida: $contas contas e $personagens personagens."
