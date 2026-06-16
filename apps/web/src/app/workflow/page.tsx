"use client";

import { useEffect, useState } from "react";
import { AppShell } from "@/components/app-shell";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { apiClient } from "@/lib/api-client";

export default function WorkflowPage() {
  const [inbox, setInbox] = useState<unknown[]>([]);
  const [notifications, setNotifications] = useState<unknown[]>([]);
  const [definitions, setDefinitions] = useState<unknown[]>([]);

  useEffect(() => {
    Promise.all([
      apiClient.get("/workflow/inbox"),
      apiClient.get("/workflow/notifications"),
      apiClient.get("/workflow/definitions"),
    ])
      .then(([i, n, d]) => {
        setInbox(i as unknown[]);
        setNotifications(n as unknown[]);
        setDefinitions(d as unknown[]);
      })
      .catch(() => {});
  }, []);

  return (
    <AppShell>
      <div className="space-y-6">
        <h1 className="text-2xl font-bold">Approvals & Notifications</h1>
        <div className="grid md:grid-cols-3 gap-6">
          <Card>
            <CardHeader>
              <CardTitle>Approval Inbox ({inbox.length})</CardTitle>
            </CardHeader>
            <CardContent className="text-sm text-muted-foreground">
              Pending multi-level approvals for purchase and leave requests.
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle>Notifications ({notifications.length})</CardTitle>
            </CardHeader>
            <CardContent className="text-sm">
              {(notifications as { title: string; body: string }[])
                .slice(0, 5)
                .map((n, i) => (
                  <p key={i} className="mb-2">
                    <strong>{n.title}</strong> — {n.body}
                  </p>
                ))}
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle>Workflows ({definitions.length})</CardTitle>
            </CardHeader>
            <CardContent className="text-sm text-muted-foreground">
              Active approval workflow definitions.
            </CardContent>
          </Card>
        </div>
      </div>
    </AppShell>
  );
}
