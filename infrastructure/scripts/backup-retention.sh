#!/usr/bin/env bash
# Backup retention: 7 daily, 4 weekly, 3 monthly
set -euo pipefail

BACKUP_DIR="${BACKUP_DIR:-/var/erpflow/backups}"
DAILY_KEEP="${BACKUP_RETENTION_DAYS:-7}"
WEEKLY_KEEP="${BACKUP_RETENTION_WEEKS:-4}"
MONTHLY_KEEP="${BACKUP_RETENTION_MONTHS:-3}"

mkdir -p "$BACKUP_DIR/daily" "$BACKUP_DIR/weekly" "$BACKUP_DIR/monthly"

# Promote Sunday backup to weekly
if [ "$(date +%u)" = "7" ]; then
  LATEST="$(ls -t "$BACKUP_DIR/daily"/*.sql.gz 2>/dev/null | head -1 || true)"
  if [ -n "$LATEST" ]; then
    cp "$LATEST" "$BACKUP_DIR/weekly/nexera_$(date +%Y_week%V).sql.gz"
  fi
fi

# Promote 1st-of-month to monthly
if [ "$(date +%d)" = "01" ]; then
  LATEST="$(ls -t "$BACKUP_DIR/daily"/*.sql.gz 2>/dev/null | head -1 || true)"
  if [ -n "$LATEST" ]; then
    cp "$LATEST" "$BACKUP_DIR/monthly/nexera_$(date +%Y_%m).sql.gz"
  fi
fi

ls -t "$BACKUP_DIR/daily"/*.sql.gz 2>/dev/null | tail -n +$((DAILY_KEEP + 1)) | xargs rm -f 2>/dev/null || true
ls -t "$BACKUP_DIR/weekly"/*.sql.gz 2>/dev/null | tail -n +$((WEEKLY_KEEP + 1)) | xargs rm -f 2>/dev/null || true
ls -t "$BACKUP_DIR/monthly"/*.sql.gz 2>/dev/null | tail -n +$((MONTHLY_KEEP + 1)) | xargs rm -f 2>/dev/null || true

echo "Retention applied: daily=$DAILY_KEEP weekly=$WEEKLY_KEEP monthly=$MONTHLY_KEEP"
