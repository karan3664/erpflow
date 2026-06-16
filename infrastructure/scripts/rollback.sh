#!/usr/bin/env bash
# Rollback to previous IMAGE_TAG
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
cd "$ROOT"

PREV_TAG="${1:?Usage: rollback.sh <previous-image-tag>}"
ENV_FILE="${ENV_FILE:-infrastructure/docker/.env.production}"
COMPOSE="docker compose -f infrastructure/docker/docker-compose.prod.yml --env-file $ENV_FILE"

export IMAGE_TAG="$PREV_TAG"
echo "Rolling back to tag: $PREV_TAG"
$COMPOSE pull api web admin worker 2>/dev/null || true
$COMPOSE up -d api web admin worker nginx
API_URL="${SMOKE_API_URL:-http://localhost:4000/api/v1}" node "$ROOT/infrastructure/scripts/smoke-test.mjs" "$API_URL"
echo "Rollback complete"
