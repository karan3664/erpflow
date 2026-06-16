# ERPFlow Super Admin Guide

## Access

- URL: `https://admin.erpflow.io` (or `http://localhost:3001` in dev)
- Default: `admin@erpflow.io` / `SuperAdmin@123`

## Dashboard

- Tenant counts, MRR/ARR, live server health (CPU, memory, disk, DB/Redis).
- Suspend or activate tenants from the tenant table.

## Platform API

| Endpoint                              | Description             |
| ------------------------------------- | ----------------------- |
| `GET /platform/dashboard`             | Metrics + system health |
| `GET /platform/server-health`         | Detailed server metrics |
| `GET /platform/tenants`               | All tenants             |
| `PATCH /platform/tenants/:id/suspend` | Suspend tenant          |
| `GET /storage/status`                 | R2/local storage driver |

## Pilot tenants

Seeded pilots (password `Pilot@123`):

- `admin@pilot-textiles.test`
- `admin@pilot-auto.test`
- `admin@pilot-foods.test`

## Deployment

See `infrastructure/scripts/deploy.sh` and `docs/launch-checklist.md`.
