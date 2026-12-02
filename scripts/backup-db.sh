#!/usr/bin/env bash
# Nightly logical backup of the Venaxa database.
# Cron: 15 3 * * * /opt/venaxa/scripts/backup-db.sh >> /var/log/venaxa-backup.log 2>&1
set -euo pipefail

cd "$(dirname "$0")/.."

STAMP="$(date +%F-%H%M%S)"
BACKUP_DIR="${BACKUP_DIR:-/var/backups/venaxa}"
POSTGRES_USER="${POSTGRES_USER:-venaxa}"
POSTGRES_DB="${POSTGRES_DB:-venaxa}"
RETENTION_DAYS="${RETENTION_DAYS:-14}"
TARGET="$BACKUP_DIR/venaxa-$STAMP.dump"

mkdir -p "$BACKUP_DIR"

# Custom format is already compressed; do not gzip it twice.
docker compose exec -T postgres pg_dump -U "$POSTGRES_USER" -d "$POSTGRES_DB" -Fc > "$TARGET"

# A dump that cannot be listed is not a backup.
if [ ! -s "$TARGET" ]; then
  echo "backup FAILED: $TARGET is empty" >&2
  exit 1
fi

# pg_restore needs a seekable file, so verify a copy inside the container.
docker compose cp "$TARGET" postgres:/tmp/verify.dump > /dev/null
if ! docker compose exec -T postgres pg_restore -l /tmp/verify.dump > /dev/null; then
  docker compose exec -T postgres rm -f /tmp/verify.dump
  echo "backup FAILED: $TARGET is not a valid archive" >&2
  exit 1
fi
docker compose exec -T postgres rm -f /tmp/verify.dump

find "$BACKUP_DIR" -name 'venaxa-*.dump' -mtime "+$RETENTION_DAYS" -delete

echo "backup ok: $TARGET ($(du -h "$TARGET" | cut -f1))"
