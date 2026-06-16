"use client";

import { useEffect, useState } from "react";
import { AppShell } from "@/components/app-shell";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { apiClient } from "@/lib/api-client";

export default function ApiSettingsPage() {
  const [usage, setUsage] = useState<Record<string, unknown> | null>(null);
  const [keys, setKeys] = useState<unknown[]>([]);
  const [webhooks, setWebhooks] = useState<unknown[]>([]);
  const [keyName, setKeyName] = useState("Production");
  const [newKey, setNewKey] = useState<string | null>(null);

  async function load() {
    const [u, k, w] = await Promise.all([
      apiClient.get("/api-mgmt/usage"),
      apiClient.get("/api-mgmt/keys"),
      apiClient.get("/api-mgmt/webhooks"),
    ]);
    setUsage(u as Record<string, unknown>);
    setKeys(k as unknown[]);
    setWebhooks(w as unknown[]);
  }

  useEffect(() => {
    load().catch(() => {});
  }, []);

  async function createKey(e: React.FormEvent) {
    e.preventDefault();
    const res = await apiClient.post<{ plainKey: string }>("/api-mgmt/keys", {
      name: keyName,
      scopes: ["read"],
    });
    setNewKey(res.plainKey);
    await load();
  }

  async function createWebhook() {
    await apiClient.post("/api-mgmt/webhooks", {
      url: "mock://webhook-test",
      events: ["order.created"],
    });
    await load();
  }

  return (
    <AppShell>
      <div className="space-y-6">
        <h1 className="text-2xl font-bold">API Management</h1>
        {usage && (
          <Card>
            <CardContent className="pt-6 text-sm">
              Last 24h requests:{" "}
              {(usage.last24h as { total: number })?.total ?? 0}
            </CardContent>
          </Card>
        )}
        <Card>
          <CardHeader>
            <CardTitle>API Keys ({keys.length})</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={createKey} className="flex gap-4 max-w-md">
              <div className="flex-1">
                <Label>Name</Label>
                <Input
                  value={keyName}
                  onChange={(e) => setKeyName(e.target.value)}
                />
              </div>
              <Button type="submit" className="self-end">
                Generate
              </Button>
            </form>
            {newKey && (
              <p className="mt-4 text-xs break-all text-amber-700">
                Copy now: {newKey}
              </p>
            )}
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Webhooks ({webhooks.length})</CardTitle>
          </CardHeader>
          <CardContent>
            <Button onClick={createWebhook}>Add test webhook</Button>
          </CardContent>
        </Card>
      </div>
    </AppShell>
  );
}
