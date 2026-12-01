#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."

STAMP="$(date +%F)"
BACKUP_DIR="${BACKUP_DIR:-/backups}"
POSTGRES_USER="${POSTGRES_USER:-venaxa}"
POSTGRES_DB="${POSTGRES_DB:-venaxa}"
RCLONE_REMOTE="${RCLONE_REMOTE:-b2:venaxa-backups}"

mkdir -p "$BACKUP_DIR"

docker compose exec -T postgres pg_dump -U "$POSTGRES_USER" "$POSTGRES_DB" \
  | gzip > "$BACKUP_DIR/venaxa_${STAMP}.sql.gz"

if command -v rclone >/dev/null 2>&1; then
  rclone copy "$BACKUP_DIR/venaxa_${STAMP}.sql.gz" "$RCLONE_REMOTE"
fi

find "$BACKUP_DIR" -name 'venaxa_*.sql.gz' -mtime +14 -delete

echo "Backup complete: $BACKUP_DIR/venaxa_${STAMP}.sql.gz"
