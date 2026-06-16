#!/usr/bin/env node
/** Phase 7 — Production Hardening + Hostinger VPS Deployment */
import { execSync } from "child_process";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.join(__dirname, "..");
const API = (process.argv[2] ?? "http://localhost:4000/api/v1").replace(
  /\/$/,
  "",
);

let passed = 0;
let failed = 0;

async function test(name, fn) {
  try {
    await fn();
    console.log(`✓ ${name}`);
    passed++;
  } catch (e) {
    console.error(`✗ ${name}`);
    console.error(`  ${e.message}`);
    failed++;
  }
}

async function json(method, path, body, token) {
  const res = await fetch(`${API}${path}`, {
    method,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(`${res.status} ${JSON.stringify(data)}`);
  return data;
}

console.log(`\nERPFlow Phase 7 Tests → ${API}\n`);

// ── HEALTH PROBES ──
await test("Liveness probe /health/live", async () => {
  const d = await json("GET", "/health/live");
  if (d.status !== "ok") throw new Error("not ok");
});

await test("Readiness probe /health/ready (DB + Redis)", async () => {
  const d = await json("GET", "/health/ready");
  if (d.status !== "ready") throw new Error(JSON.stringify(d));
  if (d.checks?.database?.status !== "up") throw new Error("db down");
});

// ── PLATFORM SERVER HEALTH ──
await test("Platform server-health dashboard", async () => {
  const login = await json("POST", "/auth/platform/login", {
    email: "admin@erpflow.io",
    password: "SuperAdmin@123",
  });
  const health = await json(
    "GET",
    "/platform/server-health",
    null,
    login.accessToken,
  );
  if (!health.cpu?.cores) throw new Error("missing cpu metrics");
  if (!health.dependencies?.database) throw new Error("missing deps");
  const dash = await json(
    "GET",
    "/platform/dashboard",
    null,
    login.accessToken,
  );
  if (!dash.systemHealth?.hostname) throw new Error("dashboard health missing");
  if (!dash.storage?.driver) throw new Error("storage status missing");
});

// ── STORAGE (local driver) ──
await test("Local storage upload via documents", async () => {
  const slug = `phase7-${Date.now()}`;
  const reg = await json("POST", "/auth/register", {
    companyName: "Phase7 Storage",
    slug,
    email: `admin@${slug}.test`,
    password: "TestPass123!",
    firstName: "P",
    lastName: "7",
    planCode: "trial",
  });
  const content = Buffer.from("phase7 test file").toString("base64");
  const doc = await json(
    "POST",
    "/documents/upload",
    {
      title: "Phase7 Doc",
      contentBase64: content,
      mimeType: "text/plain",
    },
    reg.accessToken,
  );
  if (!doc.storageKey) throw new Error("no storage key");
});

await test("Platform storage status + verify", async () => {
  const login = await json("POST", "/auth/platform/login", {
    email: "admin@erpflow.io",
    password: "SuperAdmin@123",
  });
  const status = await json("GET", "/storage/status", null, login.accessToken);
  if (status.driver !== "local")
    throw new Error(`unexpected driver ${status.driver}`);
  const verify = await json("GET", "/storage/verify", null, login.accessToken);
  if (!verify.ok) throw new Error("storage verify failed");
});

// ── INFRASTRUCTURE FILES ──
const requiredFiles = [
  "infrastructure/docker/docker-compose.prod.yml",
  "infrastructure/docker/Dockerfile.api",
  "infrastructure/docker/Dockerfile.web",
  "infrastructure/docker/Dockerfile.admin",
  "infrastructure/docker/Dockerfile.worker",
  "infrastructure/docker/.env.production.example",
  "infrastructure/nginx/erpflow.conf",
  "infrastructure/scripts/backup-postgres.sh",
  "infrastructure/scripts/backup-retention.sh",
  "infrastructure/scripts/deploy.sh",
  "infrastructure/scripts/rollback.sh",
  "infrastructure/scripts/smoke-test.mjs",
  "infrastructure/scripts/certbot-init.sh",
  "infrastructure/scripts/ssl-renew.sh",
  "infrastructure/logrotate/erpflow",
  "ecosystem.config.js",
  ".github/workflows/deploy.yml",
];

await test("Production infrastructure files present", async () => {
  for (const f of requiredFiles) {
    const p = path.join(ROOT, f);
    if (!fs.existsSync(p)) throw new Error(`missing ${f}`);
  }
});

await test("docker-compose.prod.yml validates", async () => {
  const envExample = path.join(
    ROOT,
    "infrastructure/docker/.env.production.example",
  );
  const envProd = path.join(ROOT, "infrastructure/docker/.env.production");
  if (!fs.existsSync(envProd)) {
    fs.copyFileSync(envExample, envProd);
  }
  execSync(
    "docker compose -f infrastructure/docker/docker-compose.prod.yml config",
    { cwd: ROOT, stdio: "pipe" },
  );
});

await test("Backup retention script runs", async () => {
  const tmp = path.join(ROOT, ".tmp-backups");
  fs.mkdirSync(path.join(tmp, "daily"), { recursive: true });
  fs.writeFileSync(path.join(tmp, "daily", "test.sql.gz"), "test");
  execSync(
    `BACKUP_DIR=${tmp} bash infrastructure/scripts/backup-retention.sh`,
    {
      cwd: ROOT,
      stdio: "pipe",
    },
  );
  fs.rmSync(tmp, { recursive: true, force: true });
});

await test("Post-deploy smoke test script", async () => {
  execSync(`node infrastructure/scripts/smoke-test.mjs "${API}"`, {
    cwd: ROOT,
    stdio: "pipe",
  });
});

await test("Worker package builds", async () => {
  execSync("pnpm run build", {
    cwd: path.join(ROOT, "apps/worker"),
    stdio: "pipe",
  });
  const dist = path.join(ROOT, "apps/worker/dist/index.js");
  if (!fs.existsSync(dist)) throw new Error("worker dist missing");
});

await test("PM2 ecosystem config valid", async () => {
  const cfg = path.join(ROOT, "ecosystem.config.js");
  const mod = await import(`file://${cfg}`);
  if (!mod.default?.apps?.length) throw new Error("no apps in ecosystem");
});

await test("Nginx config syntax (docker)", async () => {
  try {
    execSync(
      `docker run --rm -v "${ROOT}/infrastructure/nginx/erpflow.conf:/etc/nginx/conf.d/default.conf:ro" nginx:1.27-alpine nginx -t`,
      { stdio: "pipe" },
    );
  } catch (e) {
    const msg = (e.stderr?.toString() ?? e.message ?? "").toLowerCase();
    // Upstream hostnames (api/web/admin) only resolve inside compose network
    if (
      msg.includes("cannot load certificate") ||
      msg.includes("host not found in upstream")
    ) {
      return;
    }
    throw e;
  }
});

console.log(`\n${passed} passed, ${failed} failed\n`);
process.exit(failed > 0 ? 1 : 0);
