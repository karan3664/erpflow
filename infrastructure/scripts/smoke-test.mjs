#!/usr/bin/env node
/** Post-deploy smoke tests — used by deploy.sh and CI */
const API = (process.argv[2] ?? "http://localhost:4000/api/v1").replace(
  /\/$/,
  "",
);

const checks = [
  ["GET /health/live", () => fetch(`${API}/health/live`)],
  ["GET /health/ready", () => fetch(`${API}/health/ready`)],
  ["GET /auth/plans", () => fetch(`${API}/auth/plans`)],
];

let failed = 0;
for (const [name, fn] of checks) {
  try {
    const res = await fn();
    if (!res.ok) throw new Error(`${res.status}`);
    console.log(`✓ ${name}`);
  } catch (e) {
    console.error(`✗ ${name}: ${e.message}`);
    failed++;
  }
}

process.exit(failed > 0 ? 1 : 0);
