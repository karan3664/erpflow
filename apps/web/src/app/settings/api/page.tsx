"use client";

import { useEffect, useState } from "react";
import { AppShell } from "@/components/app-shell";
import { StatusBadge } from "@/components/status-badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { apiClient } from "@/lib/api-client";

type ApiKey = {
  id: string;
  name: string;
  keyPrefix: string;
  scopes: string[];
  isActive: boolean;
  lastUsedAt: string | null;
  createdAt: string;
};

type Webhook = {
  id: string;
  url: string;
  events: string[];
  isActive: boolean;
  createdAt: string;
};

const WEBHOOK_EVENTS = [
  "order.created",
  "invoice.paid",
  "lead.created",
  "user.invited",
];

export default function ApiSettingsPage() {
  const [usage, setUsage] = useState<Record<string, unknown> | null>(null);
  const [keys, setKeys] = useState<ApiKey[]>([]);
  const [webhooks, setWebhooks] = useState<Webhook[]>([]);
  const [keyName, setKeyName] = useState("Production");
  const [newKey, setNewKey] = useState<string | null>(null);
  const [webhookUrl, setWebhookUrl] = useState("");
  const [webhookEvents, setWebhookEvents] = useState<string[]>([
    "order.created",
  ]);
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState<string | null>(null);

  async function load() {
    const [u, k, w] = await Promise.all([
      apiClient.get("/api-mgmt/usage"),
      apiClient.get("/api-mgmt/keys"),
      apiClient.get("/api-mgmt/webhooks"),
    ]);
    setUsage(u as Record<string, unknown>);
    setKeys(k as ApiKey[]);
    setWebhooks(w as Webhook[]);
  }

  useEffect(() => {
    load().catch(() => {});
  }, []);

  async function createKey(e: React.FormEvent) {
    e.preventDefault();
    const res = await apiClient.post<{ plainKey: string }>("/api-mgmt/keys", {
      name: keyName,
      scopes: ["read", "write"],
    });
    setNewKey(res.plainKey);
    setMessage("Copy the API key now — it won't be shown again.");
    await load();
  }

  async function revokeKey(id: string) {
    if (!confirm("Revoke this API key?")) return;
    setLoading(id);
    try {
      await apiClient.delete(`/api-mgmt/keys/${id}`);
      await load();
    } finally {
      setLoading(null);
    }
  }

  async function rotateKey(id: string) {
    setLoading(id);
    try {
      const res = await apiClient.post<{ plainKey: string }>(
        `/api-mgmt/keys/${id}/rotate`,
      );
      setNewKey(res.plainKey);
      setMessage("Key rotated. Copy the new key below.");
      await load();
    } finally {
      setLoading(null);
    }
  }

  function toggleEvent(event: string) {
    setWebhookEvents((prev) =>
      prev.includes(event) ? prev.filter((e) => e !== event) : [...prev, event],
    );
  }

  async function createWebhook(e: React.FormEvent) {
    e.preventDefault();
    if (!webhookUrl.trim() || !webhookEvents.length) return;
    await apiClient.post("/api-mgmt/webhooks", {
      url: webhookUrl.trim(),
      events: webhookEvents,
    });
    setWebhookUrl("");
    setMessage("Webhook created.");
    await load();
  }

  async function testWebhook(id: string) {
    setLoading(id);
    try {
      await apiClient.post(`/api-mgmt/webhooks/${id}/test`);
      setMessage("Test event sent to webhook.");
    } finally {
      setLoading(null);
    }
  }

  return (
    <AppShell>
      <div className="max-w-4xl mx-auto space-y-6">
        <div>
          <h1 className="text-2xl font-bold">API Management</h1>
          <p className="text-sm text-muted-foreground mt-1">
            API keys, usage, and outbound webhooks for integrations.
          </p>
        </div>

        {message && (
          <p className="text-sm text-green-700 bg-green-50 border border-green-200 rounded-md px-4 py-3">
            {message}
          </p>
        )}

        {usage && (
          <Card>
            <CardHeader>
              <CardTitle>Usage (24h)</CardTitle>
            </CardHeader>
            <CardContent className="text-sm grid grid-cols-2 md:grid-cols-4 gap-4">
              <div>
                <p className="text-muted-foreground">Total requests</p>
                <p className="text-xl font-semibold">
                  {(usage.last24h as { total?: number })?.total ?? 0}
                </p>
              </div>
              <div>
                <p className="text-muted-foreground">Success rate</p>
                <p className="text-xl font-semibold">
                  {Math.round(
                    (1 -
                      ((usage.last24h as { errorRate?: number })?.errorRate ??
                        0)) *
                      100,
                  )}
                  %
                </p>
              </div>
              <div>
                <p className="text-muted-foreground">Errors</p>
                <p className="text-xl font-semibold">
                  {(usage.last24h as { errors?: number })?.errors ?? 0}
                </p>
              </div>
              <div>
                <p className="text-muted-foreground">Active keys</p>
                <p className="text-xl font-semibold">
                  {keys.filter((k) => k.isActive).length}
                </p>
              </div>
            </CardContent>
          </Card>
        )}

        <Card>
          <CardHeader>
            <CardTitle>API Keys</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <form
              onSubmit={createKey}
              className="flex flex-col sm:flex-row gap-4 max-w-lg"
            >
              <div className="flex-1 space-y-2">
                <Label>Key name</Label>
                <Input
                  value={keyName}
                  onChange={(e) => setKeyName(e.target.value)}
                />
              </div>
              <Button type="submit" className="self-end">
                Generate key
              </Button>
            </form>
            {newKey && (
              <div className="rounded-md border border-amber-200 bg-amber-50 p-3 text-xs break-all">
                <strong>Copy now:</strong> {newKey}
              </div>
            )}
            {keys.length > 0 && (
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b text-muted-foreground text-left">
                    <th className="pb-2">Name</th>
                    <th className="pb-2">Prefix</th>
                    <th className="pb-2">Status</th>
                    <th className="pb-2">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {keys.map((k) => (
                    <tr key={k.id} className="border-b last:border-0">
                      <td className="py-2">{k.name}</td>
                      <td className="py-2 font-mono text-xs">{k.keyPrefix}…</td>
                      <td className="py-2">
                        <StatusBadge
                          status={k.isActive ? "ACTIVE" : "INACTIVE"}
                        />
                      </td>
                      <td className="py-2 flex gap-1">
                        {k.isActive && (
                          <>
                            <Button
                              size="sm"
                              variant="outline"
                              disabled={loading === k.id}
                              onClick={() => rotateKey(k.id)}
                            >
                              Rotate
                            </Button>
                            <Button
                              size="sm"
                              variant="destructive"
                              disabled={loading === k.id}
                              onClick={() => revokeKey(k.id)}
                            >
                              Revoke
                            </Button>
                          </>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Webhooks</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <form onSubmit={createWebhook} className="space-y-4">
              <div className="space-y-2">
                <Label>Endpoint URL</Label>
                <Input
                  type="url"
                  placeholder="https://api.yourapp.com/webhooks/erpflow"
                  value={webhookUrl}
                  onChange={(e) => setWebhookUrl(e.target.value)}
                  required
                />
              </div>
              <div className="space-y-2">
                <Label>Events</Label>
                <div className="flex flex-wrap gap-3">
                  {WEBHOOK_EVENTS.map((ev) => (
                    <label
                      key={ev}
                      className="flex items-center gap-1.5 text-sm"
                    >
                      <input
                        type="checkbox"
                        className="rounded"
                        checked={webhookEvents.includes(ev)}
                        onChange={() => toggleEvent(ev)}
                      />
                      {ev}
                    </label>
                  ))}
                </div>
              </div>
              <Button type="submit">Add webhook</Button>
            </form>

            {webhooks.length > 0 && (
              <ul className="space-y-3 pt-2 border-t">
                {webhooks.map((w) => (
                  <li
                    key={w.id}
                    className="flex flex-wrap items-center justify-between gap-2 text-sm border rounded-md p-3"
                  >
                    <div>
                      <p className="font-mono text-xs break-all">{w.url}</p>
                      <p className="text-muted-foreground text-xs mt-1">
                        {w.events.join(", ")}
                      </p>
                    </div>
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={loading === w.id}
                      onClick={() => testWebhook(w.id)}
                    >
                      Send test
                    </Button>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>
    </AppShell>
  );
}
