#!/usr/bin/env bash
# SSL renewal — run via cron: 0 3 * * * /opt/erpflow/infrastructure/scripts/ssl-renew.sh
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
cd "$ROOT"

docker compose -f infrastructure/docker/docker-compose.prod.yml run --rm certbot renew --quiet
docker compose -f infrastructure/docker/docker-compose.prod.yml exec nginx nginx -s reload

echo "$(date -Iseconds) SSL renewal check complete"
