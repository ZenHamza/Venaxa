#!/usr/bin/env bash
# Redeploy on the VPS. Existing data is never touched: the database lives in an
# external Docker volume, and this script takes a backup before any migration.
set -euo pipefail
cd /opt/venaxa

echo "==> Pre-deploy database backup"
./scripts/backup-db.sh

echo "==> Building images"
docker compose build

echo "==> Starting database"
docker compose up -d postgres redis

echo "==> Applying migrations (schema changes only; rows are preserved)"
docker compose run --rm migrate

echo "==> Starting app, worker and proxy"
docker compose up -d web worker nginx

echo "==> Cleaning old images"
docker image prune -f >/dev/null

echo "Deployed at $(date -Is)"
echo "Never run: docker compose down -v  (it would try to delete volumes; pgdata is external and protected)"
