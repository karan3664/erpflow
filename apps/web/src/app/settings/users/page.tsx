"use client";

import { useEffect, useState } from "react";
import { AppShell } from "@/components/app-shell";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { apiClient } from "@/lib/api-client";

interface UserRow {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  status: string;
  role: { name: string; slug: string };
}

interface Role {
  id: string;
  name: string;
  slug: string;
}

export default function UsersPage() {
  const [users, setUsers] = useState<UserRow[]>([]);
  const [roles, setRoles] = useState<Role[]>([]);
  const [invite, setInvite] = useState({
    email: "",
    firstName: "",
    lastName: "",
    roleId: "",
  });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function load() {
    const [u, r] = await Promise.all([
      apiClient.get("/users") as Promise<UserRow[]>,
      apiClient.get("/users/roles") as Promise<Role[]>,
    ]);
    setUsers(u);
    setRoles(r);
    if (r.length && !invite.roleId)
      setInvite((p) => ({ ...p, roleId: r[0].id }));
  }

  useEffect(() => {
    load().catch(() => setError("Failed to load users"));
  }, []);

  async function handleInvite(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError("");
    try {
      await apiClient.post("/users/invite", invite);
      setInvite({
        email: "",
        firstName: "",
        lastName: "",
        roleId: roles[0]?.id ?? "",
      });
      await load();
    } catch {
      setError("Invite failed — check user limit or email");
    } finally {
      setLoading(false);
    }
  }

  return (
    <AppShell>
      <div className="max-w-5xl mx-auto space-y-6">
        <h1 className="text-2xl font-bold">Users</h1>

        <Card>
          <CardHeader>
            <CardTitle>Invite User</CardTitle>
          </CardHeader>
          <CardContent>
            <form
              onSubmit={handleInvite}
              className="grid grid-cols-1 md:grid-cols-2 gap-4"
            >
              <div className="space-y-2">
                <Label>Email</Label>
                <Input
                  type="email"
                  value={invite.email}
                  onChange={(e) =>
                    setInvite((p) => ({ ...p, email: e.target.value }))
                  }
                  required
                />
              </div>
              <div className="space-y-2">
                <Label>Role</Label>
                <select
                  className="w-full h-10 rounded-md border px-3 bg-background"
                  value={invite.roleId}
                  onChange={(e) =>
                    setInvite((p) => ({ ...p, roleId: e.target.value }))
                  }
                >
                  {roles.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="space-y-2">
                <Label>First Name</Label>
                <Input
                  value={invite.firstName}
                  onChange={(e) =>
                    setInvite((p) => ({ ...p, firstName: e.target.value }))
                  }
                  required
                />
              </div>
              <div className="space-y-2">
                <Label>Last Name</Label>
                <Input
                  value={invite.lastName}
                  onChange={(e) =>
                    setInvite((p) => ({ ...p, lastName: e.target.value }))
                  }
                  required
                />
              </div>
              {error && (
                <p className="text-sm text-destructive md:col-span-2">
                  {error}
                </p>
              )}
              <div className="md:col-span-2">
                <Button type="submit" disabled={loading}>
                  {loading ? "Sending..." : "Send Invite"}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Team ({users.length})</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b text-left text-muted-foreground">
                    <th className="pb-2 pr-4">Name</th>
                    <th className="pb-2 pr-4">Email</th>
                    <th className="pb-2 pr-4">Role</th>
                    <th className="pb-2">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {users.map((u) => (
                    <tr key={u.id} className="border-b last:border-0">
                      <td className="py-3 pr-4">
                        {u.firstName} {u.lastName}
                      </td>
                      <td className="py-3 pr-4">{u.email}</td>
                      <td className="py-3 pr-4 capitalize">{u.role.name}</td>
                      <td className="py-3">{u.status}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      </div>
    </AppShell>
  );
}
