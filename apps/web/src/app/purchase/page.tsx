"use client";

import { useEffect, useState } from "react";
import { AppShell } from "@/components/app-shell";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { apiClient } from "@/lib/api-client";
import { DataTable, formatDate } from "@/components/data-table";

interface Vendor {
  id: string;
  name: string;
  code: string;
  email: string | null;
  phone: string | null;
  isActive: boolean;
}

interface PurchaseOrder {
  id: string;
  poNumber: string;
  status: string;
  total: string | number;
  vendor?: { name: string };
  createdAt: string;
}

export default function PurchasePage() {
  const [dashboard, setDashboard] = useState<Record<string, number> | null>(
    null,
  );
  const [vendors, setVendors] = useState<Vendor[]>([]);
  const [orders, setOrders] = useState<PurchaseOrder[]>([]);
  const [form, setForm] = useState({ name: "", code: "", email: "" });

  async function load() {
    const [d, v, o] = await Promise.all([
      apiClient.get<Record<string, number>>("/purchase/dashboard"),
      apiClient.get("/purchase/vendors"),
      apiClient.get("/purchase/orders"),
    ]);
    setDashboard(d);
    setVendors(v as Vendor[]);
    setOrders(o as PurchaseOrder[]);
  }

  useEffect(() => {
    load().catch(() => {});
  }, []);

  async function createVendor(e: React.FormEvent) {
    e.preventDefault();
    await apiClient.post("/purchase/vendors", form);
    setForm({ name: "", code: "", email: "" });
    await load();
  }

  return (
    <AppShell>
      <div className="space-y-6">
        <h1 className="text-2xl font-bold">Purchase</h1>
        {dashboard && (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <Card>
              <CardContent className="pt-6">
                <p className="text-sm text-muted-foreground">Vendors</p>
                <p className="text-2xl font-bold">{dashboard.vendors}</p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="pt-6">
                <p className="text-sm text-muted-foreground">POs</p>
                <p className="text-2xl font-bold">{dashboard.purchaseOrders}</p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="pt-6">
                <p className="text-sm text-muted-foreground">GRNs</p>
                <p className="text-2xl font-bold">{dashboard.grns}</p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="pt-6">
                <p className="text-sm text-muted-foreground">Pending PRs</p>
                <p className="text-2xl font-bold">
                  {dashboard.pendingRequests}
                </p>
              </CardContent>
            </Card>
          </div>
        )}
        <Card>
          <CardHeader>
            <CardTitle>Add Vendor</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={createVendor} className="grid grid-cols-3 gap-4">
              <div>
                <Label>Name</Label>
                <Input
                  value={form.name}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, name: e.target.value }))
                  }
                  required
                />
              </div>
              <div>
                <Label>Code</Label>
                <Input
                  value={form.code}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, code: e.target.value }))
                  }
                  required
                />
              </div>
              <div>
                <Label>Email</Label>
                <Input
                  value={form.email}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, email: e.target.value }))
                  }
                />
              </div>
              <div className="col-span-3">
                <Button type="submit">Create Vendor</Button>
              </div>
            </form>
          </CardContent>
        </Card>
        <div className="grid md:grid-cols-2 gap-6">
          <Card>
            <CardHeader>
              <CardTitle>Vendors</CardTitle>
            </CardHeader>
            <CardContent>
              <DataTable
                data={vendors}
                getRowKey={(v) => v.id}
                emptyMessage="No vendors yet. Add your first vendor above."
                columns={[
                  { key: "name", header: "Name" },
                  { key: "code", header: "Code" },
                  {
                    key: "email",
                    header: "Email",
                    render: (v) => v.email ?? "—",
                  },
                  {
                    key: "isActive",
                    header: "Status",
                    render: (v) => (
                      <span
                        className={
                          v.isActive
                            ? "text-green-600"
                            : "text-muted-foreground"
                        }
                      >
                        {v.isActive ? "Active" : "Inactive"}
                      </span>
                    ),
                  },
                ]}
              />
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle>Purchase Orders</CardTitle>
            </CardHeader>
            <CardContent>
              <DataTable
                data={orders}
                getRowKey={(o) => o.id}
                emptyMessage="No purchase orders yet."
                columns={[
                  { key: "poNumber", header: "PO #" },
                  {
                    key: "vendor",
                    header: "Vendor",
                    render: (o) => o.vendor?.name ?? "—",
                  },
                  { key: "status", header: "Status" },
                  {
                    key: "total",
                    header: "Total",
                    render: (o) =>
                      `₹${Number(o.total).toLocaleString("en-IN")}`,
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
        </div>
      </div>
    </AppShell>
  );
}
