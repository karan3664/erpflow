"use client";

import { useEffect, useState } from "react";
import { AppShell } from "@/components/app-shell";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { apiClient } from "@/lib/api-client";

export default function InventoryPage() {
  const [dashboard, setDashboard] = useState<Record<string, unknown> | null>(
    null,
  );
  const [products, setProducts] = useState<unknown[]>([]);
  const [stock, setStock] = useState<unknown[]>([]);
  const [barcode, setBarcode] = useState("");
  const [lookup, setLookup] = useState<Record<string, unknown> | null>(null);
  const [form, setForm] = useState({
    sku: "",
    name: "",
    unitPrice: "100",
    barcode: "",
  });

  async function load() {
    const [d, p, s] = await Promise.all([
      apiClient.get<Record<string, unknown>>("/inventory/dashboard"),
      apiClient.get("/inventory/products"),
      apiClient.get("/inventory/stock"),
    ]);
    setDashboard(d);
    setProducts(p as unknown[]);
    setStock(s as unknown[]);
  }

  useEffect(() => {
    load().catch(() => {});
  }, []);

  async function createProduct(e: React.FormEvent) {
    e.preventDefault();
    await apiClient.post("/inventory/products", {
      sku: form.sku,
      name: form.name,
      unitPrice: Number(form.unitPrice),
      barcode: form.barcode || undefined,
    });
    setForm({ sku: "", name: "", unitPrice: "100", barcode: "" });
    await load();
  }

  async function scanBarcode() {
    if (!barcode) return;
    setLookup(
      await apiClient.get(`/inventory/barcode/${encodeURIComponent(barcode)}`),
    );
  }

  return (
    <AppShell>
      <div className="space-y-6">
        <h1 className="text-2xl font-bold">Inventory</h1>
        {dashboard && (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <Card>
              <CardContent className="pt-6">
                <p className="text-sm text-muted-foreground">Products</p>
                <p className="text-2xl font-bold">
                  {String(dashboard.products)}
                </p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="pt-6">
                <p className="text-sm text-muted-foreground">Warehouses</p>
                <p className="text-2xl font-bold">
                  {String(dashboard.warehouses)}
                </p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="pt-6">
                <p className="text-sm text-muted-foreground">Total Qty</p>
                <p className="text-2xl font-bold">
                  {String(dashboard.totalQty)}
                </p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="pt-6">
                <p className="text-sm text-muted-foreground">Low Stock</p>
                <p className="text-2xl font-bold text-amber-600">
                  {String(dashboard.lowStockCount)}
                </p>
              </CardContent>
            </Card>
          </div>
        )}
        <div className="grid md:grid-cols-2 gap-6">
          <Card>
            <CardHeader>
              <CardTitle>Add Product</CardTitle>
            </CardHeader>
            <CardContent>
              <form onSubmit={createProduct} className="space-y-3">
                <div>
                  <Label>SKU</Label>
                  <Input
                    value={form.sku}
                    onChange={(e) =>
                      setForm((p) => ({ ...p, sku: e.target.value }))
                    }
                    required
                  />
                </div>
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
                  <Label>Price</Label>
                  <Input
                    value={form.unitPrice}
                    onChange={(e) =>
                      setForm((p) => ({ ...p, unitPrice: e.target.value }))
                    }
                  />
                </div>
                <div>
                  <Label>Barcode</Label>
                  <Input
                    value={form.barcode}
                    onChange={(e) =>
                      setForm((p) => ({ ...p, barcode: e.target.value }))
                    }
                  />
                </div>
                <Button type="submit">Create Product</Button>
              </form>
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle>Barcode Scanner</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <Input
                placeholder="Scan or enter barcode"
                value={barcode}
                onChange={(e) => setBarcode(e.target.value)}
              />
              <Button onClick={scanBarcode}>Lookup</Button>
              {lookup && (
                <pre className="text-xs bg-muted p-3 rounded">
                  {JSON.stringify(lookup, null, 2)}
                </pre>
              )}
            </CardContent>
          </Card>
        </div>
        <Card>
          <CardHeader>
            <CardTitle>Stock Levels</CardTitle>
          </CardHeader>
          <CardContent>
            <pre className="text-xs overflow-auto max-h-80">
              {JSON.stringify(stock, null, 2)}
            </pre>
          </CardContent>
        </Card>
      </div>
    </AppShell>
  );
}
