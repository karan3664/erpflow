# Sprint 1 — Foundation (ERPFlow SaaS)

**Status:** In Progress | **Sprints total:** 34

See full backlog: [../15-sprint-planning.md](../15-sprint-planning.md)

## ERPFlow Additions (from Master Prompt)

- [ ] Rename branding to ERPFlow in UI
- [ ] Add `packages/ui` design tokens (#2563EB palette)
- [ ] Plan `tenant_id` migration (Sprint 2)
- [ ] Add packages: `auth`, `sdk` (Sprint 3, 27)
- [ ] Hostinger VPS deploy guide → Sprint 29–32

## Sprint 1 Stories

| ID    | Story                             | Status |
| ----- | --------------------------------- | ------ |
| S1-01 | Turborepo monorepo                | ✅     |
| S1-02 | Docker Compose (Postgres + Redis) | ✅     |
| S1-03 | Prisma platform schema            | ✅     |
| S1-04 | Prisma tenant models              | ✅     |
| S1-05 | NestJS + Swagger + health         | ✅     |
| S1-06 | CI pipeline                       | ✅     |
| S1-07 | Web + ShadCN                      | ✅     |
| S1-08 | Admin scaffold                    | ✅     |
| S1-09 | Shared packages                   | ✅     |
| S1-10 | Database seed                     | ✅     |
| S1-11 | Docs (ERD, API, ERPFlow spec)     | ✅     |

## Verify

```bash
pnpm install && pnpm db:generate
pnpm docker:up   # if port 5432 free
pnpm db:migrate && pnpm db:seed
pnpm dev
```
