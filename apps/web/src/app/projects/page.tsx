"use client";

import { useEffect, useState } from "react";
import { AppShell } from "@/components/app-shell";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { apiClient } from "@/lib/api-client";

export default function ProjectsPage() {
  const [dashboard, setDashboard] = useState<Record<string, number> | null>(
    null,
  );
  const [projects, setProjects] = useState<unknown[]>([]);
  const [assets, setAssets] = useState<unknown[]>([]);

  useEffect(() => {
    Promise.all([
      apiClient.get<Record<string, number>>("/projects/dashboard"),
      apiClient.get("/projects"),
      apiClient.get("/projects/assets"),
    ])
      .then(([d, p, a]) => {
        setDashboard(d);
        setProjects(p as unknown[]);
        setAssets(a as unknown[]);
      })
      .catch(() => {});
  }, []);

  return (
    <AppShell>
      <div className="space-y-6">
        <h1 className="text-2xl font-bold">Projects & Assets</h1>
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
        <div className="grid md:grid-cols-2 gap-6">
          <Card>
            <CardHeader>
              <CardTitle>Projects ({projects.length})</CardTitle>
            </CardHeader>
            <CardContent className="text-sm text-muted-foreground">
              Tasks, milestones, time tracking.
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle>Fixed Assets ({assets.length})</CardTitle>
            </CardHeader>
            <CardContent className="text-sm text-muted-foreground">
              Maintenance schedules and depreciation.
            </CardContent>
          </Card>
        </div>
      </div>
    </AppShell>
  );
}
