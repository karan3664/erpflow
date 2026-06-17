"use client";

import { useEffect, useState } from "react";
import { AppShell } from "@/components/app-shell";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { apiClient } from "@/lib/api-client";
import { DataTable, formatDate } from "@/components/data-table";

interface Customer {
  id: string;
  name: string;
  email: string | null;
  phone: string | null;
  gstin: string | null;
  createdAt: string;
}

export default function SalesCustomersPage() {
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [form, setForm] = useState({
    name: "",
    email: "",
    phone: "",
    gstin: "",
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function load() {
    setCustomers(await apiClient.get<Customer[]>("/sales/customers"));
  }

  useEffect(() => {
    load().catch(() => {});
  }, []);

  async function createCustomer(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError("");
    try {
      await apiClient.post("/sales/customers", {
        name: form.name.trim(),
        email: form.email.trim() || undefined,
        phone: form.phone.trim() || undefined,
        gstin: form.gstin.trim() || undefined,
      });
      setForm({ name: "", email: "", phone: "", gstin: "" });
      await load();
    } catch {
      setError(
        "Could not create customer. Check your permissions and try again.",
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <AppShell>
      <div className="max-w-5xl mx-auto space-y-6">
        <h1 className="text-2xl font-bold">Customers</h1>
        <Card>
          <CardHeader>
            <CardTitle>Add Customer</CardTitle>
          </CardHeader>
          <CardContent>
            <form
              onSubmit={createCustomer}
              className="grid grid-cols-1 md:grid-cols-2 gap-4"
            >
              <div className="space-y-2">
                <Label htmlFor="name">Company / Customer Name</Label>
                <Input
                  id="name"
                  value={form.name}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, name: e.target.value }))
                  }
                  placeholder="ABC Textiles"
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="email">Email</Label>
                <Input
                  id="email"
                  type="email"
                  value={form.email}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, email: e.target.value }))
                  }
                  placeholder="contact@abc.com"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="phone">Phone</Label>
                <Input
                  id="phone"
                  value={form.phone}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, phone: e.target.value }))
                  }
                  placeholder="9876543210"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="gstin">GSTIN</Label>
                <Input
                  id="gstin"
                  value={form.gstin}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, gstin: e.target.value }))
                  }
                  placeholder="22AAAAA0000A1Z5"
                />
              </div>
              <div className="md:col-span-2 flex items-center gap-4">
                <Button type="submit" disabled={loading}>
                  {loading ? "Saving..." : "Add Customer"}
                </Button>
                {error && <p className="text-sm text-destructive">{error}</p>}
              </div>
            </form>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>All Customers ({customers.length})</CardTitle>
          </CardHeader>
          <CardContent>
            <DataTable
              data={customers}
              getRowKey={(c) => c.id}
              emptyMessage="No customers yet. Add one above — they will appear in Quotations."
              columns={[
                { key: "name", header: "Name" },
                {
                  key: "email",
                  header: "Email",
                  render: (c) => c.email ?? "—",
                },
                {
                  key: "phone",
                  header: "Phone",
                  render: (c) => c.phone ?? "—",
                },
                {
                  key: "gstin",
                  header: "GSTIN",
                  render: (c) => c.gstin ?? "—",
                },
                {
                  key: "createdAt",
                  header: "Added",
                  render: (c) => formatDate(c.createdAt),
                },
              ]}
            />
          </CardContent>
        </Card>
      </div>
    </AppShell>
  );
}
