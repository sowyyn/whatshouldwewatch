#!/usr/bin/env bash
# Spielt What Should We Watch? auf den eigenen Server ein.
#
#   scripts/deploy.sh            App bauen + PocketBase-Hooks/Migrationen + Container neu bauen
#   scripts/deploy.sh --web      nur die App (schnell, kein Container-Neustart)
#
# Voraussetzungen: Node, SSH-Zugang zum Server. Ziel und Schlüssel stehen in scripts/deploy.env
# (Vorlage: scripts/deploy.env.example, nicht im Repo) oder in den Umgebungsvariablen WSWW_*.
# Direkt auf dem Server selbst: WSWW_HOST=local (dann ohne SSH, WSWW_KEY wird nicht gebraucht).
# Die App wird mit PUBLIC_POCKETBASE_URL=same-origin gebaut: PocketBase liefert sie selbst aus,
# App und Server laufen also unter derselben Adresse (Heimnetz und Tailscale Funnel).
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
# shellcheck disable=SC1091
[ -f "$ROOT/scripts/deploy.env" ] && . "$ROOT/scripts/deploy.env"
HOST="${WSWW_HOST:?WSWW_HOST fehlt (z. B. user@server oder local), siehe scripts/deploy.env.example}"
DIR="${WSWW_DIR:-/srv/docker/whatshouldwewatch}"
PORT="${WSWW_PORT:-8091}"
if [ "$HOST" = "local" ]; then
	# auf dem Server selbst: Befehle direkt ausführen, Dateien direkt kopieren
	SSH=(bash -c)
	put() { cp "$1" "$2"; }
else
	KEY="${WSWW_KEY:?WSWW_KEY fehlt (Pfad zum SSH-Schlüssel), siehe scripts/deploy.env.example}"
	SSH=(ssh -i "$KEY" -o BatchMode=yes "$HOST")
	put() { scp -q -i "$KEY" -o BatchMode=yes "$1" "$HOST:$2"; }
fi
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
	put docker-compose.prod.yml "$DIR/docker-compose.yml"
	"${SSH[@]}" "cd $DIR && sed -i 's/\r$//' docker-compose.yml && docker compose up -d --build 2>&1 | tail -1"
	sleep 5
fi

echo "▸ Prüfen"
"${SSH[@]}" "set -e
curl -sf http://127.0.0.1:$PORT/api/health >/dev/null || { echo '  FEHLER: Server antwortet nicht'; exit 1; }; echo '  Server: ok'
curl -sf -o /dev/null http://127.0.0.1:$PORT/ || { echo '  FEHLER: App nicht erreichbar'; exit 1; }; echo '  App: ok'
curl -sf -o /dev/null http://127.0.0.1:$PORT/suche || { echo '  FEHLER: Unterseiten nicht erreichbar'; exit 1; }; echo '  Unterseiten: ok'
curl -s -X POST -H 'Content-Type: application/json' -d '{\"token\":\"deploycheck\"}' http://127.0.0.1:$PORT/api/wsww/invites/info | grep -q '\"valid\"' || { echo '  FEHLER: API antwortet nicht wie erwartet'; exit 1; }; echo '  API: ok'"
echo "✓ Fertig"
