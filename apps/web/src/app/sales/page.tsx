"use client";

import { useEffect, useState } from "react";
import { AppShell } from "@/components/app-shell";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { apiClient } from "@/lib/api-client";
import Link from "next/link";
import { DataTable, formatCurrency, formatDate } from "@/components/data-table";

interface SalesOrder {
  id: string;
  orderNumber: string;
  status: string;
  total: string | number;
  customer?: { name: string };
  createdAt: string;
}

interface SalesInvoice {
  id: string;
  invoiceNumber: string;
  status: string;
  total: string | number;
  customer?: { name: string };
  createdAt: string;
}

export default function SalesPage() {
  const [report, setReport] = useState<Record<string, unknown> | null>(null);
  const [orders, setOrders] = useState<SalesOrder[]>([]);
  const [invoices, setInvoices] = useState<SalesInvoice[]>([]);

  useEffect(() => {
    Promise.all([
      apiClient.get("/sales/reports"),
      apiClient.get("/sales/orders"),
      apiClient.get("/sales/invoices"),
    ])
      .then(([r, o, i]) => {
        setReport(r as Record<string, unknown>);
        setOrders(o as SalesOrder[]);
        setInvoices(i as SalesInvoice[]);
      })
      .catch(() => {});
  }, []);

  return (
    <AppShell>
      <div className="space-y-6">
        <div className="flex justify-between items-center">
          <h1 className="text-2xl font-bold">Sales</h1>
          <div className="flex gap-2">
            <Link href="/sales/customers">
              <Button variant="outline">Customers</Button>
            </Link>
            <Link href="/sales/quotations">
              <Button>New Quotation</Button>
            </Link>
          </div>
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
              <DataTable
                data={orders.slice(0, 10)}
                getRowKey={(o) => o.id}
                emptyMessage="No sales orders yet."
                columns={[
                  { key: "orderNumber", header: "Order #" },
                  {
                    key: "customer",
                    header: "Customer",
                    render: (o) => o.customer?.name ?? "—",
                  },
                  { key: "status", header: "Status" },
                  {
                    key: "total",
                    header: "Total",
                    render: (o) => formatCurrency(o.total),
                  },
                  {
                    key: "createdAt",
                    header: "Date",
                    render: (o) => formatDate(o.createdAt),
                  },
                ]}
              />
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle>Invoices ({invoices.length})</CardTitle>
            </CardHeader>
            <CardContent>
              <DataTable
                data={invoices.slice(0, 10)}
                getRowKey={(i) => i.id}
                emptyMessage="No invoices yet."
                columns={[
                  { key: "invoiceNumber", header: "Invoice #" },
                  {
                    key: "customer",
                    header: "Customer",
                    render: (i) => i.customer?.name ?? "—",
                  },
                  { key: "status", header: "Status" },
                  {
                    key: "total",
                    header: "Total",
                    render: (i) => formatCurrency(i.total),
                  },
                  {
                    key: "createdAt",
                    header: "Date",
                    render: (i) => formatDate(i.createdAt),
                  },
                ]}
              />
            </CardContent>
          </Card>
        </div>
      </div>
    </AppShell>
  );
}
