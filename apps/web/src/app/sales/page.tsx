"use client";

import { useEffect, useState } from "react";
import { AppShell } from "@/components/app-shell";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { apiClient } from "@/lib/api-client";
import Link from "next/link";

export default function SalesPage() {
  const [report, setReport] = useState<Record<string, unknown> | null>(null);
  const [orders, setOrders] = useState<unknown[]>([]);
  const [invoices, setInvoices] = useState<unknown[]>([]);

  useEffect(() => {
    Promise.all([
      apiClient.get("/sales/reports"),
      apiClient.get("/sales/orders"),
      apiClient.get("/sales/invoices"),
    ])
      .then(([r, o, i]) => {
        setReport(r as Record<string, unknown>);
        setOrders(o as unknown[]);
        setInvoices(i as unknown[]);
      })
      .catch(() => {});
  }, []);

  return (
    <AppShell>
      <div className="space-y-6">
        <div className="flex justify-between items-center">
          <h1 className="text-2xl font-bold">Sales</h1>
          <Link href="/sales/quotations">
            <Button>New Quotation</Button>
          </Link>
        </div>
        {report && (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <Card>
              <CardContent className="pt-6">
                <p className="text-sm text-muted-foreground">Orders</p>
                <p className="text-2xl font-bold">
                  {String(report.totalOrders)}
                </p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="pt-6">
                <p className="text-sm text-muted-foreground">Order Value</p>
                <p className="text-2xl font-bold">
                  ₹{Math.round(Number(report.orderValue)).toLocaleString()}
                </p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="pt-6">
                <p className="text-sm text-muted-foreground">Invoiced</p>
                <p className="text-2xl font-bold">
                  ₹{Math.round(Number(report.invoicedValue)).toLocaleString()}
                </p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="pt-6">
                <p className="text-sm text-muted-foreground">Collected</p>
                <p className="text-2xl font-bold">
                  ₹{Math.round(Number(report.collectedValue)).toLocaleString()}
                </p>
              </CardContent>
            </Card>
          </div>
        )}
        <div className="grid md:grid-cols-2 gap-6">
          <Card>
            <CardHeader>
              <CardTitle>Recent Orders ({orders.length})</CardTitle>
            </CardHeader>
            <CardContent>
              <pre className="text-xs overflow-auto max-h-64">
                {JSON.stringify(orders.slice(0, 5), null, 2)}
              </pre>
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle>Invoices ({invoices.length})</CardTitle>
            </CardHeader>
            <CardContent>
              <pre className="text-xs overflow-auto max-h-64">
                {JSON.stringify(invoices.slice(0, 5), null, 2)}
              </pre>
            </CardContent>
          </Card>
        </div>
      </div>
    </AppShell>
  );
}
