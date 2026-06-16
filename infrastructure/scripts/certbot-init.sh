#!/usr/bin/env bash
# Initialize Let's Encrypt certificates for ERPFlow domains
set -euo pipefail

DOMAINS="${CERTBOT_DOMAINS:-app.erpflow.io,admin.erpflow.io,api.erpflow.io}"
EMAIL="${CERTBOT_EMAIL:-ops@erpflow.io}"

IFS=',' read -ra DOMAIN_LIST <<< "$DOMAINS"
DOMAIN_ARGS=()
for d in "${DOMAIN_LIST[@]}"; do
  DOMAIN_ARGS+=(-d "$d")
done

echo "Requesting certificates for: ${DOMAIN_LIST[*]}"

docker compose -f infrastructure/docker/docker-compose.prod.yml run --rm certbot \
  certonly --webroot -w /var/www/certbot \
  "${DOMAIN_ARGS[@]}" \
  --email "$EMAIL" \
  --agree-tos \
  --non-interactive

echo "Reload nginx after cert issuance:"
echo "  docker compose -f infrastructure/docker/docker-compose.prod.yml exec nginx nginx -s reload"
