"use client";

import { useEffect, useState } from "react";
import { AppShell } from "@/components/app-shell";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { apiClient } from "@/lib/api-client";

export default function AnalyticsPage() {
  const [kpis, setKpis] = useState<Record<string, number> | null>(null);
  const [reports, setReports] = useState<unknown[]>([]);
  const [name, setName] = useState("Sales Summary");

  async function load() {
    const [k, r] = await Promise.all([
      apiClient.get<Record<string, number>>("/analytics/kpis"),
      apiClient.get("/analytics/reports"),
    ]);
    setKpis(k);
    setReports(r as unknown[]);
  }

  useEffect(() => {
    load().catch(() => {});
  }, []);

  async function createReport(e: React.FormEvent) {
    e.preventDefault();
    await apiClient.post("/analytics/reports", {
      name,
      reportType: "sales",
      format: "CSV",
    });
    setName("");
    await load();
  }

  return (
    <AppShell>
      <div className="space-y-6">
        <h1 className="text-2xl font-bold">Analytics & Reports</h1>
        {kpis && (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {Object.entries(kpis).map(([k, v]) => (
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
            <CardTitle>New Report</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={createReport} className="flex gap-4 max-w-md">
              <div className="flex-1">
                <Label>Name</Label>
                <Input value={name} onChange={(e) => setName(e.target.value)} />
              </div>
              <Button type="submit" className="self-end">
                Create
              </Button>
            </form>
            <p className="text-sm text-muted-foreground mt-4">
              {reports.length} report(s) defined
            </p>
          </CardContent>
        </Card>
      </div>
    </AppShell>
  );
}
