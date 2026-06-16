"use client";

import { useEffect, useState } from "react";
import { AppShell } from "@/components/app-shell";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { apiClient } from "@/lib/api-client";

interface Stage {
  id: string;
  name: string;
  opportunities: { id: string; title: string; amount: string }[];
}

export default function CrmPipelinePage() {
  const [board, setBoard] = useState<Stage[]>([]);
  const [analytics, setAnalytics] = useState<Record<string, number> | null>(
    null,
  );

  useEffect(() => {
    Promise.all([
      apiClient.get<Stage[]>("/crm/pipeline/board"),
      apiClient.get<Record<string, number>>("/crm/pipeline/analytics"),
    ])
      .then(([b, a]) => {
        setBoard(b);
        setAnalytics(a);
      })
      .catch(() => {});
  }, []);

  return (
    <AppShell>
      <div className="space-y-6">
        <h1 className="text-2xl font-bold">Sales Pipeline</h1>
        {analytics && (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <Card>
              <CardContent className="pt-6">
                <p className="text-sm text-muted-foreground">Open</p>
                <p className="text-2xl font-bold">{analytics.openCount}</p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="pt-6">
                <p className="text-sm text-muted-foreground">Pipeline Value</p>
                <p className="text-2xl font-bold">
                  ₹{Math.round(analytics.openValue ?? 0).toLocaleString()}
                </p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="pt-6">
                <p className="text-sm text-muted-foreground">Won</p>
                <p className="text-2xl font-bold">{analytics.wonCount}</p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="pt-6">
                <p className="text-sm text-muted-foreground">Win Rate</p>
                <p className="text-2xl font-bold">
                  {Math.round(analytics.winRate ?? 0)}%
                </p>
              </CardContent>
            </Card>
          </div>
        )}
        <div className="flex gap-4 overflow-x-auto pb-4">
          {board.map((stage) => (
            <div
              key={stage.id}
              className="min-w-[260px] bg-muted/50 rounded-lg p-3"
            >
              <h3 className="font-semibold mb-3">
                {stage.name} ({stage.opportunities.length})
              </h3>
              <div className="space-y-2">
                {stage.opportunities.map((o) => (
                  <Card key={o.id}>
                    <CardContent className="p-3">
                      <p className="font-medium text-sm">{o.title}</p>
                      <p className="text-xs text-muted-foreground">
                        ₹{Number(o.amount).toLocaleString()}
                      </p>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    </AppShell>
  );
}
