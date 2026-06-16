/**
 * ERPFlow background worker — uptime monitoring + alert webhooks
 */
const API_URL = (process.env.API_URL ?? "http://localhost:4000/api/v1").replace(
  /\/$/,
  "",
);
const INTERVAL_SEC = Number(process.env.HEALTH_CHECK_INTERVAL_SEC ?? 60);
const WEBHOOK = process.env.UPTIME_WEBHOOK_URL ?? "mock://uptime-alert";

let consecutiveFailures = 0;
let lastAlertAt = 0;

async function checkHealth() {
  const start = Date.now();
  try {
    const res = await fetch(`${API_URL}/health/ready`, {
      signal: AbortSignal.timeout(10000),
    });
    const latencyMs = Date.now() - start;
    if (!res.ok) {
      throw new Error(`ready probe ${res.status}`);
    }
    consecutiveFailures = 0;
    console.log(
      JSON.stringify({
        event: "health_ok",
        latencyMs,
        timestamp: new Date().toISOString(),
      }),
    );
  } catch (err) {
    consecutiveFailures++;
    const msg = err instanceof Error ? err.message : "unknown";
    console.error(
      JSON.stringify({
        event: "health_fail",
        failures: consecutiveFailures,
        error: msg,
        timestamp: new Date().toISOString(),
      }),
    );
    if (consecutiveFailures >= 3 && Date.now() - lastAlertAt > 300_000) {
      await sendAlert(msg);
      lastAlertAt = Date.now();
    }
  }
}

async function sendAlert(reason: string) {
  if (WEBHOOK.startsWith("mock://")) {
    console.warn(
      JSON.stringify({
        event: "uptime_alert",
        reason,
        webhook: WEBHOOK,
        timestamp: new Date().toISOString(),
      }),
    );
    return;
  }
  try {
    await fetch(WEBHOOK, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        service: "erpflow-api",
        status: "down",
        reason,
        timestamp: new Date().toISOString(),
      }),
    });
  } catch (e) {
    console.error("Alert webhook failed:", e);
  }
}

async function main() {
  console.log(
    `ERPFlow worker started — polling ${API_URL}/health/ready every ${INTERVAL_SEC}s`,
  );
  await checkHealth();
  setInterval(checkHealth, INTERVAL_SEC * 1000);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
