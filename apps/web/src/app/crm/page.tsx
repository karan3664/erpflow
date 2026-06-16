"use client";

import { useEffect, useState } from "react";
import { AppShell } from "@/components/app-shell";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { apiClient } from "@/lib/api-client";

export default function CrmDashboardPage() {
  const [data, setData] = useState<Record<string, number> | null>(null);

  useEffect(() => {
    apiClient
      .get<Record<string, number>>("/crm/dashboard")
      .then(setData)
      .catch(() => {});
  }, []);

  const widgets = data
    ? [
        { label: "Total Leads", value: data.totalLeads },
        {
          label: "Opportunities",
          value: data.opportunityCount ?? data.totalOpportunities ?? 0,
        },
        { label: "Pending Activities", value: data.pendingActivities },
        {
          label: "Pipeline Value",
          value: `₹${Math.round(data.openValue ?? 0).toLocaleString()}`,
        },
      ]
    : [];

  return (
    <AppShell>
      <div className="max-w-5xl mx-auto space-y-6">
        <h1 className="text-2xl font-bold">CRM Dashboard</h1>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {widgets.map((w) => (
            <Card key={w.label}>
              <CardHeader>
                <CardTitle className="text-sm text-muted-foreground">
                  {w.label}
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-2xl font-bold">{w.value}</p>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    </AppShell>
  );
}
