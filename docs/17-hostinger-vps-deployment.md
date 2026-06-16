# Hostinger VPS Deployment Guide — ERPFlow SaaS

## VPS Requirements

| Spec    | Minimum          | Recommended      |
| ------- | ---------------- | ---------------- |
| RAM     | 4 GB             | 8 GB             |
| CPU     | 2 vCPU           | 4 vCPU           |
| Storage | 80 GB SSD        | 160 GB SSD       |
| OS      | Ubuntu 22.04 LTS | Ubuntu 24.04 LTS |

---

## Architecture on VPS

```
Internet
   ↓
Cloudflare (CDN + WAF + SSL optional)
   ↓
Hostinger VPS
   ├── Nginx (reverse proxy, Let's Encrypt)
   ├── Docker Compose
   │     ├── api (NestJS)
   │     ├── web (Next.js standalone)
   │     ├── admin (Next.js standalone)
   │     ├── worker (BullMQ)
   │     ├── postgres
   │     └── redis
   └── PM2 (optional fallback for Node without Docker)
```

---

## Domain Setup

| Subdomain             | Service            |
| --------------------- | ------------------ |
| `app.erpflow.io`      | Client web         |
| `admin.erpflow.io`    | Super Admin        |
| `api.erpflow.io`      | NestJS API         |
| `{client}.erpflow.io` | Tenant white-label |

---

## Step-by-Step Deployment

### 1. VPS Initial Setup

```bash
ssh root@your-vps-ip
apt update && apt upgrade -y
apt install -y docker.io docker-compose-plugin nginx certbot python3-certbot-nginx ufw
ufw allow 22,80,443/tcp && ufw enable
```

### 2. Clone & Configure

```bash
git clone <repo> /opt/erpflow
cd /opt/erpflow
cp .env.example .env.production
# Edit: DATABASE_URL, JWT secrets, R2/S3 keys, domain URLs
```

### 3. Docker Compose Production

```bash
docker compose -f infrastructure/docker/docker-compose.prod.yml up -d
docker compose exec api pnpm db:migrate:deploy
docker compose exec api pnpm db:seed
```

### 4. Nginx + SSL

```bash
certbot --nginx -d app.erpflow.io -d admin.erpflow.io -d api.erpflow.io
```

See `infrastructure/nginx/erpflow.conf` for full config.

### 5. Cloudflare

- Point A records to VPS IP
- Enable proxy (orange cloud)
- R2 bucket for file uploads
- Page rules: cache static assets

### 6. PM2 (alternative / hybrid)

```bash
pm2 start ecosystem.config.js
pm2 save && pm2 startup
```

### 7. Backups

```bash
# Cron daily at 2 AM
0 2 * * * /opt/erpflow/infrastructure/scripts/backup-db.sh
```

Backup retention: 7 daily, 4 weekly, 3 monthly.

### 8. Log Rotation

```bash
# /etc/logrotate.d/erpflow
/opt/erpflow/logs/*.log {
  daily
  rotate 14
  compress
  missingok
}
```

---

## Monitoring

| Tool                       | Purpose                  |
| -------------------------- | ------------------------ |
| PM2 monit / `docker stats` | CPU, memory              |
| Uptime Kuma (self-hosted)  | Uptime checks            |
| Super Admin dashboard      | DB health, storage usage |

---

## Sprint Integration

Deployment work is scheduled in **Sprints 29–32** (see `15-sprint-planning.md`).
