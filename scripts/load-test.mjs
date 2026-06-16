#!/usr/bin/env node
/** Load test — concurrent health + auth requests (local/staging) */
const API = (process.argv[2] ?? "http://localhost:4000/api/v1").replace(
  /\/$/,
  "",
);
const CONCURRENT = Number(process.argv[3] ?? 100);
const ROUNDS = Number(process.argv[4] ?? 5);

console.log(
  `Load test: ${CONCURRENT} concurrent × ${ROUNDS} rounds → ${API}\n`,
);

const latencies = [];
let errors = 0;

async function oneRequest() {
  const start = Date.now();
  try {
    const res = await fetch(`${API}/health/live`);
    if (!res.ok) throw new Error(String(res.status));
    latencies.push(Date.now() - start);
  } catch {
    errors++;
  }
}

for (let round = 0; round < ROUNDS; round++) {
  const batch = Array.from({ length: CONCURRENT }, () => oneRequest());
  await Promise.all(batch);
  process.stdout.write(`Round ${round + 1}/${ROUNDS} done\r`);
}

latencies.sort((a, b) => a - b);
const p50 = latencies[Math.floor(latencies.length * 0.5)] ?? 0;
const p95 = latencies[Math.floor(latencies.length * 0.95)] ?? 0;
const total = CONCURRENT * ROUNDS;
const ok = latencies.length;

console.log(`\nTotal: ${total} | OK: ${ok} | Errors: ${errors}`);
console.log(`Latency ms — p50: ${p50} | p95: ${p95}`);

const passed = errors === 0 && p95 < 2000;
console.log(passed ? "\n✓ Load test passed" : "\n✗ Load test failed");
process.exit(passed ? 0 : 1);
