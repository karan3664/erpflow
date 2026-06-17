"use client";

import { useEffect, useState } from "react";
import { AppShell } from "@/components/app-shell";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { apiClient } from "@/lib/api-client";
import { DataTable, formatCurrency, formatDate } from "@/components/data-table";
import Link from "next/link";

interface Quote {
  id: string;
  quoteNumber: string;
  status: string;
  total: string | number;
  customer?: { name: string };
  createdAt: string;
}

export default function QuotationsPage() {
  const [customers, setCustomers] = useState<{ id: string; name: string }[]>(
    [],
  );
  const [products, setProducts] = useState<
    { id: string; name: string; unitPrice: string }[]
  >([]);
  const [quotes, setQuotes] = useState<Quote[]>([]);
  const [customerId, setCustomerId] = useState("");
  const [productId, setProductId] = useState("");
  const [qty, setQty] = useState("1");

  async function load() {
    const [c, p, q] = await Promise.all([
      apiClient.get<{ id: string; name: string }[]>("/sales/customers"),
      apiClient.get<{ id: string; name: string; unitPrice: string }[]>(
        "/inventory/products",
      ),
      apiClient.get("/sales/quotations"),
    ]);
    setCustomers(c);
    setProducts(p);
    setQuotes(q as Quote[]);
    if (c.length && !customerId) setCustomerId(c[0].id);
    if (p.length && !productId) setProductId(p[0].id);
  }

  useEffect(() => {
    load().catch(() => {});
  }, []);

  async function createQuote() {
    const product = products.find((p) => p.id === productId);
    if (!product || !customerId) return;
    await apiClient.post("/sales/quotations", {
      customerId,
      lines: [
        {
          productId,
          description: product.name,
          quantity: Number(qty),
          unitPrice: Number(product.unitPrice),
          taxRate: 18,
        },
      ],
    });
    await load();
  }

  return (
    <AppShell>
      <div className="max-w-4xl mx-auto space-y-6">
        <h1 className="text-2xl font-bold">Quotations</h1>
        <Card>
          <CardHeader>
            <CardTitle>Create Quotation</CardTitle>
          </CardHeader>
          <CardContent className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Customer</Label>
              {customers.length === 0 ? (
                <p className="text-sm text-muted-foreground">
                  No customers yet.{" "}
                  <Link
                    href="/sales/customers"
                    className="text-primary hover:underline"
                  >
                    Add a customer
                  </Link>{" "}
                  first.
                </p>
              ) : (
                <select
                  className="w-full h-10 border rounded-md px-3"
                  value={customerId}
                  onChange={(e) => setCustomerId(e.target.value)}
                >
                  {customers.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              )}
            </div>
            <div className="space-y-2">
              <Label>Product</Label>
              <select
                className="w-full h-10 border rounded-md px-3"
                value={productId}
                onChange={(e) => setProductId(e.target.value)}
              >
                {products.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-2">
              <Label>Quantity</Label>
              <Input value={qty} onChange={(e) => setQty(e.target.value)} />
            </div>
            <div className="flex items-end">
              <Button onClick={createQuote}>Create Quote</Button>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>All Quotations</CardTitle>
          </CardHeader>
          <CardContent>
            <DataTable
              data={quotes}
              getRowKey={(q) => q.id}
              emptyMessage="No quotations yet. Create one above."
              columns={[
                { key: "quoteNumber", header: "Quote #" },
                {
                  key: "customer",
                  header: "Customer",
                  render: (q) => q.customer?.name ?? "—",
                },
                { key: "status", header: "Status" },
                {
                  key: "total",
                  header: "Total",
                  render: (q) => formatCurrency(q.total),
                },
                {
                  key: "createdAt",
                  header: "Date",
                  render: (q) => formatDate(q.createdAt),
                },
              ]}
            />
          </CardContent>
        </Card>
      </div>
    </AppShell>
  );
}
