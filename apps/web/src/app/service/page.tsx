"use client";

import { useEffect, useState } from "react";
import { AppShell } from "@/components/app-shell";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { apiClient } from "@/lib/api-client";

export default function ServicePage() {
  const [dashboard, setDashboard] = useState<Record<string, number> | null>(
    null,
  );
  const [kanban, setKanban] = useState<
    { status: string; tickets: unknown[] }[]
  >([]);
  const [form, setForm] = useState({ title: "", description: "" });

  async function load() {
    const [d, k] = await Promise.all([
      apiClient.get<Record<string, number>>("/service/dashboard"),
      apiClient.get<{ status: string; tickets: unknown[] }[]>(
        "/service/kanban",
      ),
    ]);
    setDashboard(d);
    setKanban(k);
  }

  useEffect(() => {
    load().catch(() => {});
  }, []);

  async function createTicket(e: React.FormEvent) {
    e.preventDefault();
    await apiClient.post("/service/tickets", form);
    setForm({ title: "", description: "" });
    await load();
  }

  return (
    <AppShell>
      <div className="space-y-6">
        <h1 className="text-2xl font-bold">Service Management</h1>
        {dashboard && (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {Object.entries(dashboard).map(([k, v]) => (
              <Card key={k}>
                <CardContent className="pt-6">
                  <p className="text-sm text-muted-foreground capitalize">
                    {k.replace(/([A-Z])/g, " $1")}
                  </p>
                  <p className="text-2xl font-bold">{v}</p>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
        <Card>
          <CardHeader>
            <CardTitle>New Service Ticket</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={createTicket} className="grid gap-4 max-w-md">
              <div>
                <Label>Title</Label>
                <Input
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                  required
                />
              </div>
              <div>
                <Label>Description</Label>
                <Input
                  value={form.description}
                  onChange={(e) =>
                    setForm({ ...form, description: e.target.value })
                  }
                />
              </div>
              <Button type="submit">Create Ticket</Button>
            </form>
          </CardContent>
        </Card>
        <div className="grid grid-cols-1 md:grid-cols-5 gap-4 overflow-x-auto">
          {kanban.map((col) => (
            <Card key={col.status} className="min-w-[180px]">
              <CardHeader className="py-3">
                <CardTitle className="text-sm">{col.status}</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                {col.tickets.length === 0 ? (
                  <p className="text-xs text-muted-foreground">No tickets</p>
                ) : (
                  (col.tickets as { id: string; title: string }[]).map((t) => (
                    <div
                      key={t.id}
                      className="text-xs p-2 rounded bg-muted truncate"
                    >
                      {t.title}
                    </div>
                  ))
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    </AppShell>
  );
}
