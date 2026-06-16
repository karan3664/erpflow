"use client";

import { useEffect, useState } from "react";
import { AppShell } from "@/components/app-shell";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { apiClient } from "@/lib/api-client";

export default function HelpdeskPage() {
  const [dashboard, setDashboard] = useState<Record<string, number> | null>(
    null,
  );
  const [tickets, setTickets] = useState<unknown[]>([]);
  const [subject, setSubject] = useState("");

  async function load() {
    const [d, t] = await Promise.all([
      apiClient.get<Record<string, number>>("/helpdesk/dashboard"),
      apiClient.get("/helpdesk/tickets"),
    ]);
    setDashboard(d);
    setTickets(t as unknown[]);
  }

  useEffect(() => {
    load().catch(() => {});
  }, []);

  async function createTicket(e: React.FormEvent) {
    e.preventDefault();
    await apiClient.post("/helpdesk/tickets", {
      subject,
      description: "Submitted via portal",
      type: "EXTERNAL",
      requesterEmail: "customer@example.com",
    });
    setSubject("");
    await load();
  }

  return (
    <AppShell>
      <div className="space-y-6">
        <h1 className="text-2xl font-bold">Help Desk</h1>
        {dashboard && (
          <div className="grid grid-cols-3 gap-4">
            {Object.entries(dashboard).map(([k, v]) => (
              <Card key={k}>
                <CardContent className="pt-6">
                  <p className="text-sm text-muted-foreground capitalize">
                    {k}
                  </p>
                  <p className="text-2xl font-bold">{v}</p>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
        <Card>
          <CardHeader>
            <CardTitle>New Ticket ({tickets.length} total)</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={createTicket} className="flex gap-4 max-w-lg">
              <div className="flex-1">
                <Label>Subject</Label>
                <Input
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  required
                />
              </div>
              <Button type="submit" className="self-end">
                Submit
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>
    </AppShell>
  );
}
