# DevOps Architecture

# Nexera Platform

## Infrastructure Overview

```mermaid
flowchart TB
    subgraph CI_CD [CI/CD - GitHub Actions]
        LINT[Lint + Type Check]
        TEST[Unit + Integration Tests]
        BUILD[Docker Build]
        PUSH[Push to ECR]
        DEPLOY[Deploy to ECS/K8s]
    end

    subgraph AWS
        R53[Route 53]
        CF[CloudFront]
        ALB[ALB]
        ECS[ECS Fargate Cluster]
        RDS[RDS PostgreSQL Multi-AZ]
        REDIS[ElastiCache Redis]
        S3[S3 Bucket]
        SM[Secrets Manager]
        CW[CloudWatch]
    end

    CI_CD --> PUSH --> ECS
    R53 --> CF --> ALB --> ECS
    ECS --> RDS
    ECS --> REDIS
    ECS --> S3
    ECS --> SM
    ECS --> CW
```

## Docker Setup

### Local Development (`docker-compose.yml`)

```yaml
services:
  postgres: # PostgreSQL 16
  redis: # Redis 7
  api: # NestJS (hot reload)
  web: # Next.js client
  admin: # Next.js admin
```

### Production Images

| Service | Base                        | Size Target |
| ------- | --------------------------- | ----------- |
| API     | node:20-alpine              | < 200MB     |
| Web     | node:20-alpine (standalone) | < 150MB     |
| Admin   | node:20-alpine (standalone) | < 150MB     |
| Worker  | node:20-alpine              | < 200MB     |

## CI/CD Pipeline

### On Pull Request

1. Install dependencies (`pnpm install`)
2. Lint all packages (`pnpm lint`)
3. Type check (`pnpm build`)
4. Run unit tests (`pnpm test`)
5. Run integration tests (with test DB)
6. Build Docker images (no push)

### On Merge to `main`

1. All PR checks
2. Build + push Docker images to ECR
3. Deploy to staging ECS
4. Run smoke tests
5. Manual approval gate
6. Deploy to production ECS (blue-green)

### On Tag `v*`

1. Full pipeline
2. Deploy to production
3. Create GitHub release

## Kubernetes (Alternative to ECS)

```yaml
# Deployments
- nexera-api (replicas: 3, HPA: 3-20)
- nexera-web (replicas: 2, HPA: 2-10)
- nexera-admin (replicas: 1)
- nexera-worker (replicas: 2, HPA: 2-10)

# Services
- ClusterIP for internal
- Ingress (nginx) for external

# HPA Triggers
- CPU > 70%
- Memory > 80%
- Custom: request queue depth > 100
```

## Monitoring

| Tool                           | Purpose                                  |
| ------------------------------ | ---------------------------------------- |
| CloudWatch Metrics             | CPU, memory, request count, latency      |
| CloudWatch Logs                | Structured JSON logs from all services   |
| CloudWatch Alarms              | Error rate > 1%, p95 > 500ms, disk > 80% |
| Sentry                         | Application error tracking               |
| Uptime Robot / Route 53 Health | External uptime monitoring               |

### Key Dashboards

- API request rate, error rate, p50/p95/p99 latency
- Active tenants, subscription status distribution
- Queue depth (BullMQ), job failure rate
- Database connections, slow queries
- Redis memory, hit rate

## Logging

Structured JSON format:

```json
{
  "timestamp": "2026-06-16T10:00:00Z",
  "level": "info",
  "service": "nexera-api",
  "requestId": "uuid",
  "tenantId": "uuid",
  "userId": "uuid",
  "method": "POST",
  "path": "/api/v1/crm/leads",
  "statusCode": 201,
  "durationMs": 45
}
```

## Backup Strategy

| Component      | Method                            | Frequency  | Retention  |
| -------------- | --------------------------------- | ---------- | ---------- |
| PostgreSQL     | RDS automated snapshots           | Daily      | 35 days    |
| PostgreSQL     | Manual snapshot before migrations | On demand  | 90 days    |
| S3 documents   | Cross-region replication          | Continuous | Indefinite |
| Redis          | RDB snapshots                     | Hourly     | 7 days     |
| Tenant schemas | pg_dump per schema                | Weekly     | 90 days    |

### Recovery

- **RPO:** 1 hour (point-in-time recovery via RDS)
- **RTO:** 4 hours (restore from snapshot + redeploy)
- **Tenant restore:** Individual schema restore from weekly dump

## Secrets Management

All secrets in AWS Secrets Manager:

- `nexera/prod/database-url`
- `nexera/prod/jwt-secret`
- `nexera/prod/stripe-key`
- `nexera/prod/razorpay-key`
- `nexera/prod/firebase-key`

Injected as environment variables at container startup. Never in code or Docker images.

## Nginx Configuration

- TLS termination at ALB/CloudFront
- Rate limiting: 100 req/s per IP
- Gzip compression
- Static asset caching (1 year)
- WebSocket support for real-time notifications
- Tenant subdomain routing: `{slug}.nexera.io → web service`

## Environment Strategy

| Environment | Purpose                  | URL               |
| ----------- | ------------------------ | ----------------- |
| Local       | Development              | localhost         |
| Staging     | QA + integration testing | staging.nexera.io |
| Production  | Live customers           | app.nexera.io     |

## Implementation Files

- `infrastructure/docker/docker-compose.yml`
- `infrastructure/docker/Dockerfile.api`
- `infrastructure/kubernetes/` — K8s manifests
- `infrastructure/nginx/nginx.conf`
- `.github/workflows/ci.yml`
- `.github/workflows/deploy-production.yml`
- `infrastructure/scripts/backup-db.sh`
