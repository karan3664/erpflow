# ERPFlow Support Runbook — Week 1 War Room

## Severity levels

| Level | Response          | Examples                         |
| ----- | ----------------- | -------------------------------- |
| P1    | 15 min            | API down, data loss, auth broken |
| P2    | 1 hour            | Module errors, billing failures  |
| P3    | Next business day | UI bugs, report issues           |

## First response checklist

1. Check `GET /api/v1/health/ready` — DB and Redis status.
2. Review Super Admin **Server Health** dashboard.
3. Check worker logs for uptime alerts.
4. Verify recent deploy: `infrastructure/scripts/smoke-test.mjs`.

## Common fixes

### API not ready

```bash
docker compose -f infrastructure/docker/docker-compose.prod.yml restart api
```

### Database connection

```bash
docker compose -f infrastructure/docker/docker-compose.prod.yml ps postgres
bash infrastructure/scripts/backup-postgres.sh  # verify pg_dump works
```

### Rollback deploy

```bash
bash infrastructure/scripts/rollback.sh <previous-image-tag>
```

### Billing webhook missed

```bash
curl -X POST http://localhost:4000/api/v1/billing/checkout/mock-complete \
  -H "Authorization: Bearer <tenant-admin-token>" \
  -H "Content-Type: application/json" \
  -d '{"sessionId":"<id>","provider":"STRIPE"}'
```

## Escalation

- Platform on-call: ops@erpflow.io
- Database: restore from `/var/erpflow/backups/daily/`

## Post-incident

- Log in audit trail
- Update CHANGELOG if customer-facing
