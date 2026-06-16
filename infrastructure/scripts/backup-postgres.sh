#!/usr/bin/env bash
# Daily PostgreSQL backup with gzip compression
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
BACKUP_DIR="${BACKUP_DIR:-/var/erpflow/backups}"
POSTGRES_USER="${POSTGRES_USER:-nexera}"
POSTGRES_DB="${POSTGRES_DB:-nexera}"
TIMESTAMP="$(date +%Y%m%d_%H%M%S)"
FILENAME="nexera_${TIMESTAMP}.sql.gz"

mkdir -p "$BACKUP_DIR/daily"

if [ -n "${DATABASE_URL:-}" ]; then
  pg_dump "$DATABASE_URL" | gzip > "$BACKUP_DIR/daily/$FILENAME"
elif docker compose -f infrastructure/docker/docker-compose.prod.yml ps postgres -q 2>/dev/null | grep -q .; then
  docker compose -f infrastructure/docker/docker-compose.prod.yml exec -T postgres \
    pg_dump -U "$POSTGRES_USER" "$POSTGRES_DB" | gzip > "$BACKUP_DIR/daily/$FILENAME"
else
  PGPASSWORD="${POSTGRES_PASSWORD:-nexera}" pg_dump -h localhost -p 5433 -U "$POSTGRES_USER" "$POSTGRES_DB" \
    | gzip > "$BACKUP_DIR/daily/$FILENAME"
fi

echo "Backup saved: $BACKUP_DIR/daily/$FILENAME"
"$ROOT/infrastructure/scripts/backup-retention.sh" 2>/dev/null || true
