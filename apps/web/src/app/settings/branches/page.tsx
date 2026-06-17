"use client";

import { useEffect, useState } from "react";
import { AppShell } from "@/components/app-shell";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { apiClient } from "@/lib/api-client";

interface Department {
  id: string;
  name: string;
}

interface Branch {
  id: string;
  name: string;
  code: string;
  city: string | null;
  isHeadOffice: boolean;
  departments?: Department[];
  _count?: { users: number };
}

export default function BranchesPage() {
  const [branches, setBranches] = useState<Branch[]>([]);
  const [form, setForm] = useState({ name: "", code: "", city: "" });
  const [deptForm, setDeptForm] = useState({ branchId: "", name: "" });
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  async function load() {
    setBranches((await apiClient.get("/branches")) as Branch[]);
  }

  useEffect(() => {
    load().catch(() => setError("Failed to load branches"));
  }, []);

  useEffect(() => {
    if (branches.length && !deptForm.branchId) {
      setDeptForm((p) => ({ ...p, branchId: branches[0].id }));
    }
  }, [branches, deptForm.branchId]);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setMessage("");
    try {
      await apiClient.post("/branches", form);
      setForm({ name: "", code: "", city: "" });
      setMessage("Branch created.");
      await load();
    } catch {
      setError("Failed to create branch — check plan branch limit");
    }
  }

  async function handleDept(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    try {
      await apiClient.post("/branches/departments", deptForm);
      setDeptForm((p) => ({ ...p, name: "" }));
      setMessage("Department added.");
      await load();
    } catch {
      setError("Failed to add department");
    }
  }

  return (
    <AppShell>
      <div className="max-w-4xl mx-auto space-y-6">
        <div>
          <h1 className="text-2xl font-bold">Branches</h1>
          <p className="text-sm text-muted-foreground mt-1">
            Offices and departments for role scope (branch / department level).
          </p>
        </div>

        {message && (
          <p className="text-sm text-green-700 bg-green-50 border border-green-200 rounded-md px-4 py-3">
            {message}
          </p>
        )}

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
                  placeholder="MUM"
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
                <Button type="submit">Create branch</Button>
              </div>
            </form>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Add Department</CardTitle>
          </CardHeader>
          <CardContent>
            <form
              onSubmit={handleDept}
              className="grid grid-cols-1 md:grid-cols-2 gap-4"
            >
              <div className="space-y-2">
                <Label>Branch</Label>
                <select
                  className="w-full h-10 rounded-md border px-3 bg-background"
                  value={deptForm.branchId}
                  onChange={(e) =>
                    setDeptForm((p) => ({ ...p, branchId: e.target.value }))
                  }
                >
                  {branches.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.name} ({b.code})
                    </option>
                  ))}
                </select>
              </div>
              <div className="space-y-2">
                <Label>Department name</Label>
                <Input
                  value={deptForm.name}
                  onChange={(e) =>
                    setDeptForm((p) => ({ ...p, name: e.target.value }))
                  }
                  placeholder="Sales, Accounts, Production..."
                  required
                />
              </div>
              <div className="md:col-span-2">
                <Button type="submit">Add department</Button>
              </div>
            </form>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Locations ({branches.length})</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {branches.map((b) => (
              <div key={b.id} className="border rounded-lg p-4">
                <div className="flex flex-wrap justify-between gap-2 mb-2">
                  <span className="font-medium">
                    {b.name} ({b.code})
                    {b.isHeadOffice && (
                      <span className="ml-2 text-xs bg-primary/10 text-primary px-2 py-0.5 rounded-full">
                        HQ
                      </span>
                    )}
                  </span>
                  <span className="text-sm text-muted-foreground">
                    {b.city ?? "—"} · {b._count?.users ?? 0} users
                  </span>
                </div>
                {b.departments?.length ? (
                  <ul className="text-sm text-muted-foreground flex flex-wrap gap-2">
                    {b.departments.map((d) => (
                      <li
                        key={d.id}
                        className="bg-muted px-2 py-0.5 rounded text-xs"
                      >
                        {d.name}
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-xs text-muted-foreground">
                    No departments yet
                  </p>
                )}
              </div>
            ))}
          </CardContent>
        </Card>
      </div>
    </AppShell>
  );
}
