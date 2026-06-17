"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useSelector } from "react-redux";
import { AppShell } from "@/components/app-shell";
import { StatusBadge } from "@/components/status-badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { apiClient } from "@/lib/api-client";
import { RootState } from "@/store";

interface UserRow {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  status: string;
  role: { id: string; name: string; slug: string };
}

interface Role {
  id: string;
  name: string;
  slug: string;
}

export default function UsersPage() {
  const tenantSlug = useSelector((s: RootState) => s.tenant.tenant?.slug ?? "");
  const [users, setUsers] = useState<UserRow[]>([]);
  const [roles, setRoles] = useState<Role[]>([]);
  const [invite, setInvite] = useState({
    email: "",
    firstName: "",
    lastName: "",
    roleId: "",
    password: "",
    autoPassword: true,
  });
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [loading, setLoading] = useState(false);
  const [savingUserId, setSavingUserId] = useState<string | null>(null);

  async function load() {
    const [u, r] = await Promise.all([
      apiClient.get("/users") as Promise<UserRow[]>,
      apiClient.get("/roles") as Promise<Role[]>,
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
    setSuccess("");
    if (!invite.autoPassword && invite.password.length < 8) {
      setError("Password must be at least 8 characters");
      setLoading(false);
      return;
    }
    try {
      const res = (await apiClient.post("/users/invite", {
        email: invite.email,
        firstName: invite.firstName,
        lastName: invite.lastName,
        roleId: invite.roleId,
        ...(invite.autoPassword ? {} : { password: invite.password }),
      })) as {
        user: UserRow;
        temporaryPassword?: string;
      };
      const pwd = res.temporaryPassword ?? invite.password;
      setSuccess(
        `User created. Login: workspace "${tenantSlug}", email ${res.user.email}` +
          (pwd ? `, temp password: ${pwd}` : ""),
      );
      setInvite({
        email: "",
        firstName: "",
        lastName: "",
        roleId: roles[0]?.id ?? "",
        password: "",
        autoPassword: true,
      });
      await load();
    } catch {
      setError("Invite failed — duplicate email or user limit reached");
    } finally {
      setLoading(false);
    }
  }

  async function changeRole(userId: string, roleId: string) {
    setSavingUserId(userId);
    setError("");
    try {
      await apiClient.patch(`/users/${userId}`, { roleId });
      await load();
    } catch {
      setError("Could not update role");
    } finally {
      setSavingUserId(null);
    }
  }

  async function toggleStatus(user: UserRow) {
    const next = user.status === "ACTIVE" ? "INACTIVE" : "ACTIVE";
    if (
      next === "INACTIVE" &&
      !confirm(`Deactivate ${user.email}? They won't be able to log in.`)
    ) {
      return;
    }
    setSavingUserId(user.id);
    try {
      await apiClient.patch(`/users/${user.id}`, { status: next });
      await load();
    } catch {
      setError("Could not update status");
    } finally {
      setSavingUserId(null);
    }
  }

  return (
    <AppShell>
      <div className="max-w-5xl mx-auto space-y-6">
        <div>
          <h1 className="text-2xl font-bold">Users</h1>
          <p className="text-sm text-muted-foreground mt-1">
            Add team members to your workspace and assign a role. Custom roles:{" "}
            <Link href="/settings/roles" className="text-primary underline">
              Settings → Roles
            </Link>
          </p>
        </div>

        {tenantSlug && (
          <p className="text-sm bg-muted/50 border rounded-md px-4 py-3">
            <strong>Workspace slug (login):</strong>{" "}
            <code className="text-primary">{tenantSlug}</code> — share this with
            new users at the login page.
          </p>
        )}

        {success && (
          <p className="text-sm text-green-700 bg-green-50 border border-green-200 rounded-md px-4 py-3 break-all">
            {success}
          </p>
        )}

        <Card>
          <CardHeader>
            <CardTitle>Add team member</CardTitle>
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
                <Label>First name</Label>
                <Input
                  value={invite.firstName}
                  onChange={(e) =>
                    setInvite((p) => ({ ...p, firstName: e.target.value }))
                  }
                  required
                />
              </div>
              <div className="space-y-2">
                <Label>Last name</Label>
                <Input
                  value={invite.lastName}
                  onChange={(e) =>
                    setInvite((p) => ({ ...p, lastName: e.target.value }))
                  }
                  required
                />
              </div>
              <div className="space-y-2 md:col-span-2">
                <label className="flex items-center gap-2 text-sm">
                  <input
                    type="checkbox"
                    checked={invite.autoPassword}
                    onChange={(e) =>
                      setInvite((p) => ({
                        ...p,
                        autoPassword: e.target.checked,
                      }))
                    }
                    className="rounded"
                  />
                  Auto-generate temporary password (shown after create)
                </label>
              </div>
              {!invite.autoPassword && (
                <div className="space-y-2 md:col-span-2">
                  <Label>Password</Label>
                  <Input
                    type="password"
                    minLength={8}
                    value={invite.password}
                    onChange={(e) =>
                      setInvite((p) => ({ ...p, password: e.target.value }))
                    }
                    required
                  />
                </div>
              )}
              {error && (
                <p className="text-sm text-destructive md:col-span-2">
                  {error}
                </p>
              )}
              <div className="md:col-span-2">
                <Button type="submit" disabled={loading}>
                  {loading ? "Creating..." : "Create user"}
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
                    <th className="pb-2 pr-4">Status</th>
                    <th className="pb-2">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {users.map((u) => (
                    <tr key={u.id} className="border-b last:border-0">
                      <td className="py-3 pr-4">
                        {u.firstName} {u.lastName}
                      </td>
                      <td className="py-3 pr-4">{u.email}</td>
                      <td className="py-3 pr-4">
                        <select
                          className="h-8 rounded border px-2 bg-background text-xs max-w-[160px]"
                          value={u.role.id}
                          disabled={savingUserId === u.id}
                          onChange={(e) => changeRole(u.id, e.target.value)}
                        >
                          {roles.map((r) => (
                            <option key={r.id} value={r.id}>
                              {r.name}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td className="py-3 pr-4">
                        <StatusBadge status={u.status} />
                      </td>
                      <td className="py-3">
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          disabled={savingUserId === u.id}
                          onClick={() => toggleStatus(u)}
                        >
                          {u.status === "ACTIVE" ? "Deactivate" : "Activate"}
                        </Button>
                      </td>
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
