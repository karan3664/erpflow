"use client";

import { useEffect, useState } from "react";
import { AppShell } from "@/components/app-shell";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { apiClient } from "@/lib/api-client";

export default function QuotationsPage() {
  const [customers, setCustomers] = useState<{ id: string; name: string }[]>(
    [],
  );
  const [products, setProducts] = useState<
    { id: string; name: string; unitPrice: string }[]
  >([]);
  const [quotes, setQuotes] = useState<unknown[]>([]);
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
    setQuotes(q as unknown[]);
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
            <pre className="text-xs overflow-auto">
              {JSON.stringify(quotes, null, 2)}
            </pre>
          </CardContent>
        </Card>
      </div>
    </AppShell>
  );
}
