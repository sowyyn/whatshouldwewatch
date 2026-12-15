#!/bin/sh
# Nächtliches Backup von What Should We Watch? (PocketBase).
# Läuft per crontab auf dem Server, z. B.:
#   30 3 * * * /srv/docker/whatshouldwewatch/backup.sh >> /srv/docker/whatshouldwewatch/backup.log 2>&1
# Einstellungen (Ziele, Backup-Repo) stehen in backup.env neben diesem Skript (nicht im Repo):
#   WSWW_BACKUP_DEST=/pfad/zur/externen/platte/whatshouldwewatch
#   WSWW_BACKUP_REPO=git@github.com:<du>/<app>-backups.git
#
# 1. Konsistente Kopie der SQLite-Datenbanken im laufenden Betrieb (sqlite3 .backup)
# 2. Archiv auf der externen Platte: täglich (KEEP_DAYS Tage) und am 1. jedes Monats dauerhaft
# 3. Verschlüsselte Kopie (AES-256, Passphrase-Datei) in ein privates Git-Repo;
#    die Git-Historie bewahrt jeden Tag dauerhaft auf.
#
# Wiederherstellen: siehe README.md im Backup-Repo und im Projekt-Repo, Abschnitt „Backups“.
set -eu

# shellcheck disable=SC1091
[ -f "$(dirname "$0")/backup.env" ] && . "$(dirname "$0")/backup.env"

CONTAINER=whatshouldwewatch
DATA="${WSWW_DATA:-/srv/appdata/whatshouldwewatch}"
DEST="${WSWW_BACKUP_DEST:?WSWW_BACKUP_DEST fehlt (backup.env)}"
KEEP_DAYS=14
STAMP=$(date +%Y-%m-%d_%H%M)
TMP=backup_tmp
ARCHIVE="$DEST/wsww-$STAMP.tar.gz"

OFFSITE_REPO="${WSWW_BACKUP_REPO:?WSWW_BACKUP_REPO fehlt (backup.env)}"
OFFSITE_DIR="$(cd "$(dirname "$0")" && pwd)/offsite"
PASSFILE="$HOME/.config/whatshouldwewatch/backup-passphrase"
DEPLOY_KEY="$HOME/.ssh/wsww_backup_deploy"

mkdir -p "$DEST/monthly"

# --- 1. Konsistente Kopie --------------------------------------------------
docker exec "$CONTAINER" sh -c "
  rm -rf /pb/pb_data/$TMP && mkdir -p /pb/pb_data/$TMP &&
  sqlite3 /pb/pb_data/data.db '.backup /pb/pb_data/$TMP/data.db' &&
  sqlite3 /pb/pb_data/auxiliary.db '.backup /pb/pb_data/$TMP/auxiliary.db' &&
  if [ -d /pb/pb_data/storage ]; then cp -a /pb/pb_data/storage /pb/pb_data/$TMP/; fi
"

# --- 2. Archiv auf der externen Platte -------------------------------------
tar -czf "$ARCHIVE" -C "$DATA/$TMP" .
docker exec "$CONTAINER" rm -rf "/pb/pb_data/$TMP"

if [ "$(date +%d)" = "01" ]; then
  cp "$ARCHIVE" "$DEST/monthly/"
fi
find "$DEST" -maxdepth 1 -name 'wsww-*.tar.gz' -mtime +"$KEEP_DAYS" -delete

echo "$(date -Is) Lokal ok: $ARCHIVE"

# --- 3. Verschlüsselt zu GitHub ---------------------------------------------
# Ein Fehler hier (z. B. kein Internet) bricht das lokale Backup nicht ab.
(
  set -eu
  export GIT_SSH_COMMAND="ssh -i $DEPLOY_KEY -o IdentitiesOnly=yes -o BatchMode=yes -o StrictHostKeyChecking=accept-new"
  if [ ! -d "$OFFSITE_DIR/.git" ]; then
    git clone -q "$OFFSITE_REPO" "$OFFSITE_DIR"
  fi
  cd "$OFFSITE_DIR"
  git config user.name "wsww-backup (Laptop)"
  git config user.email "wsww-backup@localhost"
  git fetch -q origin 2>/dev/null && git reset -q --hard origin/main 2>/dev/null || true

  openssl enc -aes-256-cbc -pbkdf2 -iter 600000 -salt \
    -in "$ARCHIVE" -out wsww-backup.tar.gz.enc -pass "file:$PASSFILE"
  {
    echo "Backup:  $STAMP"
    echo "SHA-256 (unverschlüsselt): $(sha256sum "$ARCHIVE" | cut -d' ' -f1)"
    echo "Größe   (unverschlüsselt): $(stat -c %s "$ARCHIVE") Bytes"
  } > LAST_BACKUP.txt

  git add wsww-backup.tar.gz.enc LAST_BACKUP.txt
  git commit -q -m "Backup $STAMP"
  git push -q origin HEAD:main
  echo "$(date -Is) GitHub ok: Backup $STAMP"
) || echo "$(date -Is) WARNUNG: Upload zu GitHub fehlgeschlagen (lokales Backup ist trotzdem da)"
