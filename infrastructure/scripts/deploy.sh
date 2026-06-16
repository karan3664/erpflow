#!/usr/bin/env bash
# Rolling deploy to Hostinger VPS — blue-green style via IMAGE_TAG swap
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
cd "$ROOT"

ENV_FILE="${ENV_FILE:-infrastructure/docker/.env.production}"
COMPOSE="docker compose -f infrastructure/docker/docker-compose.prod.yml --env-file $ENV_FILE"
TAG="${IMAGE_TAG:-$(git rev-parse --short HEAD 2>/dev/null || echo latest)}"

echo "==> Building images (tag: $TAG)"
export IMAGE_TAG="$TAG"
$COMPOSE build api web admin worker

echo "==> Running migrations"
$COMPOSE run --rm api node -e "
  const { execSync } = require('child_process');
  try { execSync('npx prisma migrate deploy', { stdio: 'inherit', cwd: '/app/packages/database' }); }
  catch { console.log('Migration skipped — run manually if needed'); }
" 2>/dev/null || echo "Migration step skipped (dev/local)"

echo "==> Rolling update"
$COMPOSE up -d --no-deps --build api
sleep 5
$COMPOSE up -d --no-deps web admin worker nginx

echo "==> Post-deploy smoke tests"
API_URL="${SMOKE_API_URL:-http://localhost:4000/api/v1}" node "$ROOT/infrastructure/scripts/smoke-test.mjs" "$API_URL"

echo "==> Deploy complete (tag: $TAG)"
