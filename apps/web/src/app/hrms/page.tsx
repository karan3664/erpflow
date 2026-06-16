"use client";

import { useEffect, useState } from "react";
import { AppShell } from "@/components/app-shell";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { apiClient } from "@/lib/api-client";

export default function HrmsPage() {
  const [dashboard, setDashboard] = useState<Record<string, number> | null>(
    null,
  );
  const [employees, setEmployees] = useState<unknown[]>([]);
  const [attendance, setAttendance] = useState<unknown[]>([]);
  const [form, setForm] = useState({
    employeeCode: "",
    firstName: "",
    lastName: "",
    email: "",
  });

  async function load() {
    const [d, e, a] = await Promise.all([
      apiClient.get<Record<string, number>>("/hrms/dashboard"),
      apiClient.get("/hrms/employees"),
      apiClient.get("/hrms/attendance"),
    ]);
    setDashboard(d);
    setEmployees(e as unknown[]);
    setAttendance(a as unknown[]);
  }

  useEffect(() => {
    load().catch(() => {});
  }, []);

  async function createEmployee(e: React.FormEvent) {
    e.preventDefault();
    await apiClient.post("/hrms/employees", {
      ...form,
      joinDate: new Date().toISOString(),
    });
    setForm({ employeeCode: "", firstName: "", lastName: "", email: "" });
    await load();
  }

  return (
    <AppShell>
      <div className="space-y-6">
        <h1 className="text-2xl font-bold">HRMS</h1>
        {dashboard && (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <Card>
              <CardContent className="pt-6">
                <p className="text-sm text-muted-foreground">Employees</p>
                <p className="text-2xl font-bold">{dashboard.employees}</p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="pt-6">
                <p className="text-sm text-muted-foreground">Present Today</p>
                <p className="text-2xl font-bold">{dashboard.presentToday}</p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="pt-6">
                <p className="text-sm text-muted-foreground">Pending Leaves</p>
                <p className="text-2xl font-bold">{dashboard.pendingLeaves}</p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="pt-6">
                <p className="text-sm text-muted-foreground">Open Jobs</p>
                <p className="text-2xl font-bold">{dashboard.openJobs}</p>
              </CardContent>
            </Card>
          </div>
        )}
        <Card>
          <CardHeader>
            <CardTitle>Add Employee</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={createEmployee} className="grid grid-cols-2 gap-4">
              <div>
                <Label>Employee Code</Label>
                <Input
                  value={form.employeeCode}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, employeeCode: e.target.value }))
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
              <div>
                <Label>First Name</Label>
                <Input
                  value={form.firstName}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, firstName: e.target.value }))
                  }
                  required
                />
              </div>
              <div>
                <Label>Last Name</Label>
                <Input
                  value={form.lastName}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, lastName: e.target.value }))
                  }
                  required
                />
              </div>
              <div className="col-span-2">
                <Button type="submit">Create Employee</Button>
              </div>
            </form>
          </CardContent>
        </Card>
        <div className="grid md:grid-cols-2 gap-6">
          <Card>
            <CardHeader>
              <CardTitle>Employees</CardTitle>
            </CardHeader>
            <CardContent>
              <pre className="text-xs overflow-auto max-h-64">
                {JSON.stringify(employees, null, 2)}
              </pre>
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle>Attendance</CardTitle>
            </CardHeader>
            <CardContent>
              <pre className="text-xs overflow-auto max-h-64">
                {JSON.stringify(attendance, null, 2)}
              </pre>
            </CardContent>
          </Card>
        </div>
      </div>
    </AppShell>
  );
}
