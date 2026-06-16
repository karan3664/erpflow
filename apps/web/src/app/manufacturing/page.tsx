"use client";

import { useEffect, useState } from "react";
import { AppShell } from "@/components/app-shell";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { apiClient } from "@/lib/api-client";

export default function ManufacturingPage() {
  const [dashboard, setDashboard] = useState<Record<string, number> | null>(
    null,
  );
  const [boms, setBoms] = useState<unknown[]>([]);
  const [orders, setOrders] = useState<unknown[]>([]);

  useEffect(() => {
    Promise.all([
      apiClient.get<Record<string, number>>("/manufacturing/dashboard"),
      apiClient.get("/manufacturing/boms"),
      apiClient.get("/manufacturing/orders"),
    ])
      .then(([d, b, o]) => {
        setDashboard(d);
        setBoms(b as unknown[]);
        setOrders(o as unknown[]);
      })
      .catch(() => {});
  }, []);

  return (
    <AppShell>
      <div className="space-y-6">
        <h1 className="text-2xl font-bold">Manufacturing</h1>
        {dashboard && (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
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
        <div className="grid md:grid-cols-2 gap-6">
          <Card>
            <CardHeader>
              <CardTitle>Bills of Materials ({boms.length})</CardTitle>
            </CardHeader>
            <CardContent className="text-sm text-muted-foreground">
              Manage BOMs and component lists from the API.
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle>Production Orders ({orders.length})</CardTitle>
            </CardHeader>
            <CardContent className="text-sm text-muted-foreground">
              Track work orders and MRP suggestions.
            </CardContent>
          </Card>
        </div>
      </div>
    </AppShell>
  );
}
