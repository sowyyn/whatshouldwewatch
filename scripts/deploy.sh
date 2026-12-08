#!/usr/bin/env bash
# Spielt What Should We Watch? auf den Heimserver (Laptop) ein.
#
#   scripts/deploy.sh            App bauen + PocketBase-Hooks/Migrationen + Container neu bauen
#   scripts/deploy.sh --web      nur die App (schnell, kein Container-Neustart)
#
# Voraussetzungen: Node, SSH-Schlüssel ~/.ssh/id_deploy mit Zugang zum Server.
# Die App wird mit PUBLIC_POCKETBASE_URL=/ gebaut: PocketBase liefert sie selbst aus,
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
PUBLIC_POCKETBASE_URL=/ npm run build --silent

echo "▸ App hochladen"
# in einen neuen Ordner entpacken und dann austauschen, damit nie eine halbe App ausgeliefert wird
tar -C build -cf - . | "${SSH[@]}" "set -e; rm -rf $DIR/pb_public.new; mkdir -p $DIR/pb_public.new; tar -C $DIR/pb_public.new -xf -; rm -rf $DIR/pb_public.old; [ -d $DIR/pb_public ] && mv $DIR/pb_public $DIR/pb_public.old; mv $DIR/pb_public.new $DIR/pb_public; rm -rf $DIR/pb_public.old"

if ! $WEB_ONLY; then
	echo "▸ PocketBase-Dateien hochladen"
	cd "$ROOT/pocketbase"
	tar -cf - Dockerfile backup.sh pb_hooks pb_migrations | "${SSH[@]}" "set -e; cd $DIR; tar -xf -; sed -i 's/\r$//' backup.sh Dockerfile pb_hooks/*.js pb_migrations/*.js; chmod +x backup.sh"
	scp -q -i "$KEY" -o BatchMode=yes docker-compose.prod.yml "$HOST:$DIR/docker-compose.yml"
	"${SSH[@]}" "cd $DIR && sed -i 's/\r$//' docker-compose.yml && docker compose up -d --build 2>&1 | tail -1"
	sleep 5
fi

echo "▸ Prüfen"
"${SSH[@]}" "curl -sf http://127.0.0.1:8091/api/health >/dev/null && echo '  Server: ok'; curl -sf -o /dev/null http://127.0.0.1:8091/ && echo '  App: ok'; curl -sf -o /dev/null http://127.0.0.1:8091/suche && echo '  Unterseiten: ok'"
echo "✓ Fertig"
