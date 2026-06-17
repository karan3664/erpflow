#!/usr/bin/env node
/**
 * Start Postgres + Redis for local dev with pre-flight checks.
 * Usage: node scripts/docker-dev-up.mjs
 */
import { spawnSync } from "child_process";
import { setTimeout } from "timers/promises";
import { fileURLToPath } from "url";
import path from "path";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const composeFile = path.join(root, "infrastructure/docker/docker-compose.yml");

const IMAGES = ["postgres:16-alpine", "redis:7-alpine"];

function run(cmd, args, opts = {}) {
  const r = spawnSync(cmd, args, {
    stdio: "inherit",
    shell: process.platform === "win32",
    ...opts,
  });
  return r.status ?? 1;
}

function dockerOk() {
  const v = spawnSync("docker", ["info"], {
    stdio: "pipe",
    shell: process.platform === "win32",
    encoding: "utf8",
  });
  if (v.status === 0) return true;
  console.error(`
❌ Docker is not running or not installed.

Windows:
  1. Install Docker Desktop: https://www.docker.com/products/docker-desktop/
  2. Open Docker Desktop — wait until "Engine running"
  3. Settings → General → enable "Use the WSL 2 based engine"
  4. Close and reopen PowerShell, then run: pnpm docker:up

Mac: Open Docker Desktop from Applications.
`);
  return false;
}

async function pullWithRetry(image, attempts = 3) {
  for (let i = 1; i <= attempts; i++) {
    console.log(`\n📥 Pulling ${image} (attempt ${i}/${attempts})...`);
    const code = run("docker", ["pull", image]);
    if (code === 0) return true;
    if (i < attempts) {
      console.log("   Retry in 5s...");
      await setTimeout(5000);
    }
  }
  console.error(`
❌ Failed to pull ${image}.

Common fixes (Windows):
  • Restart Docker Desktop
  • Disconnect VPN / corporate proxy
  • Run manually: docker pull ${image}
  • Docker Desktop → Troubleshoot → Restart
  • Check internet / firewall allows registry-1.docker.io

If pull works manually but compose fails, run:
  docker compose -f infrastructure/docker/docker-compose.yml up -d
`);
  return false;
}

console.log("ERPFlow — starting local database (Postgres + Redis)\n");

if (!dockerOk()) process.exit(1);

for (const img of IMAGES) {
  if (!(await pullWithRetry(img))) process.exit(1);
}

console.log("\n🚀 Starting containers...\n");
const up = run("docker", ["compose", "-f", composeFile, "up", "-d"]);
if (up !== 0) {
  console.error(
    "\n❌ docker compose up failed. Try: docker compose -f infrastructure/docker/docker-compose.yml logs",
  );
  process.exit(up);
}

const ps = spawnSync("docker", ["compose", "-f", composeFile, "ps"], {
  stdio: "inherit",
  shell: process.platform === "win32",
});

console.log(`
✅ Done.

  PostgreSQL  → localhost:5433  (user/pass/db: nexera)
  Redis       → localhost:6380

Next:
  pnpm db:migrate && pnpm db:seed
  cd apps/api && pnpm dev
`);

process.exit(ps.status ?? 0);
