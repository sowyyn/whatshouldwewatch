#!/usr/bin/env bash
# Spielt What Should We Watch? auf den Heimserver (Laptop) ein.
#
#   scripts/deploy.sh            App bauen + PocketBase-Hooks/Migrationen + Container neu bauen
#   scripts/deploy.sh --web      nur die App (schnell, kein Container-Neustart)
#
# Voraussetzungen: Node, SSH-Schlüssel ~/.ssh/id_deploy mit Zugang zum Server.
# Die App wird mit PUBLIC_POCKETBASE_URL=same-origin gebaut: PocketBase liefert sie selbst aus,
# App und Server laufen also unter derselben Adresse (Heimnetz und Tailscale Funnel).
set -euo pipefail

HOST="${WSWW_HOST:-user@server}"
KEY="${WSWW_KEY:-$HOME/.ssh/id_deploy}"
DIR=/srv/docker/whatshouldwewatch
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
SSH=(ssh -i "$KEY" -o BatchMode=yes "$HOST")
WEB_ONLY=false
[ "${1:-}" = "--web" ] && WEB_ONLY=true

echo "▸ App bauen"
cd "$ROOT/web"
PUBLIC_POCKETBASE_URL=same-origin npm run build --silent
# Sicherheitsnetz: keine lokalen Adressen oder umgeschriebenen Windows-Pfade in der App
if grep -rqE "127\.0\.0\.1:8090|Program Files|[A-Z]:/" build/_app; then
	echo "  FEHLER: Die gebaute App enthält eine falsche Server-Adresse. Abbruch." >&2
	exit 1
fi
echo "▸ App hochladen"
# Erst vollständig in einen Nachbarordner entpacken, dann den Inhalt im Ordner austauschen.
# Den Ordner selbst nicht ersetzen: Docker hält per Bind-Mount den alten Ordner fest.
tar -C build -cf - . | "${SSH[@]}" "set -e; rm -rf $DIR/pb_public.new; mkdir -p $DIR/pb_public.new $DIR/pb_public; tar -C $DIR/pb_public.new -xf -; find $DIR/pb_public -mindepth 1 -delete; cp -a $DIR/pb_public.new/. $DIR/pb_public/; rm -rf $DIR/pb_public.new"

if ! $WEB_ONLY; then
	echo "▸ PocketBase-Dateien hochladen"
	cd "$ROOT/pocketbase"
	tar -cf - Dockerfile backup.sh pb_hooks pb_migrations | "${SSH[@]}" "set -e; cd $DIR; tar -xf -; sed -i 's/\r$//' backup.sh Dockerfile pb_hooks/*.js pb_migrations/*.js; chmod +x backup.sh"
	scp -q -i "$KEY" -o BatchMode=yes docker-compose.prod.yml "$HOST:$DIR/docker-compose.yml"
	"${SSH[@]}" "cd $DIR && sed -i 's/\r$//' docker-compose.yml && docker compose up -d --build 2>&1 | tail -1"
	sleep 5
fi

echo "▸ Prüfen"
"${SSH[@]}" "set -e
curl -sf http://127.0.0.1:8091/api/health >/dev/null || { echo '  FEHLER: Server antwortet nicht'; exit 1; }; echo '  Server: ok'
curl -sf -o /dev/null http://127.0.0.1:8091/ || { echo '  FEHLER: App nicht erreichbar'; exit 1; }; echo '  App: ok'
curl -sf -o /dev/null http://127.0.0.1:8091/suche || { echo '  FEHLER: Unterseiten nicht erreichbar'; exit 1; }; echo '  Unterseiten: ok'
curl -s 'http://127.0.0.1:8091/api/wsww/invites/info?token=deploycheck' | grep -q '\"valid\"' || { echo '  FEHLER: API antwortet nicht wie erwartet'; exit 1; }; echo '  API: ok'"
echo "✓ Fertig"
