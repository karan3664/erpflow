"use client";

import { useEffect, useState } from "react";
import { AppShell } from "@/components/app-shell";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { apiClient } from "@/lib/api-client";

interface Branch {
  id: string;
  name: string;
  code: string;
  city: string | null;
  isHeadOffice: boolean;
}

export default function BranchesPage() {
  const [branches, setBranches] = useState<Branch[]>([]);
  const [form, setForm] = useState({ name: "", code: "", city: "" });
  const [error, setError] = useState("");

  async function load() {
    setBranches((await apiClient.get("/branches")) as Branch[]);
  }

  useEffect(() => {
    load().catch(() => setError("Failed to load branches"));
  }, []);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    try {
      await apiClient.post("/branches", form);
      setForm({ name: "", code: "", city: "" });
      await load();
    } catch {
      setError("Failed to create branch");
    }
  }

  return (
    <AppShell>
      <div className="max-w-4xl mx-auto space-y-6">
        <h1 className="text-2xl font-bold">Branches</h1>
        <Card>
          <CardHeader>
            <CardTitle>Add Branch</CardTitle>
          </CardHeader>
          <CardContent>
            <form
              onSubmit={handleCreate}
              className="grid grid-cols-1 md:grid-cols-3 gap-4"
            >
              <div className="space-y-2">
                <Label>Name</Label>
                <Input
                  value={form.name}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, name: e.target.value }))
                  }
                  required
                />
              </div>
              <div className="space-y-2">
                <Label>Code</Label>
                <Input
                  value={form.code}
                  onChange={(e) =>
                    setForm((p) => ({
                      ...p,
                      code: e.target.value.toUpperCase(),
                    }))
                  }
                  required
                />
              </div>
              <div className="space-y-2">
                <Label>City</Label>
                <Input
                  value={form.city}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, city: e.target.value }))
                  }
                />
              </div>
              {error && (
                <p className="text-sm text-destructive md:col-span-3">
                  {error}
                </p>
              )}
              <div className="md:col-span-3">
                <Button type="submit">Create Branch</Button>
              </div>
            </form>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Locations ({branches.length})</CardTitle>
          </CardHeader>
          <CardContent>
            <ul className="space-y-2">
              {branches.map((b) => (
                <li
                  key={b.id}
                  className="flex justify-between border-b pb-2 last:border-0"
                >
                  <span>
                    {b.name} ({b.code})
                    {b.isHeadOffice && (
                      <span className="ml-2 text-xs bg-primary/10 text-primary px-2 py-0.5 rounded-full">
                        HQ
                      </span>
                    )}
                  </span>
                  <span className="text-muted-foreground">{b.city ?? "—"}</span>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      </div>
    </AppShell>
  );
}
