"use client";

import { useEffect, useMemo, useState } from "react";
import {
  PERMISSION_MODULE_LABELS,
  groupPermissionsByModule,
  isModuleVisibleInNav,
  permissionIdsForModule,
  readPermissionIdsForModule,
} from "@nexera/shared";
import { AppShell } from "@/components/app-shell";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { apiClient } from "@/lib/api-client";

type RoleScope = "TENANT" | "BRANCH" | "DEPARTMENT";

interface Permission {
  id: string;
  module: string;
  action: string;
  resource: string;
  slug: string;
  description?: string | null;
}

interface RoleRow {
  id: string;
  name: string;
  slug: string;
  scope: RoleScope;
  isSystem: boolean;
  rolePermissions: { permission: Permission }[];
  _count: { users: number };
}

const SCOPES: { value: RoleScope; label: string }[] = [
  { value: "TENANT", label: "Whole company" },
  { value: "BRANCH", label: "Branch only" },
  { value: "DEPARTMENT", label: "Department only" },
];

function modulesLabelForRole(role: RoleRow): string {
  if (role.rolePermissions.some((rp) => rp.permission.slug === "*")) {
    return "All modules";
  }
  const modules = new Set(
    role.rolePermissions.map((rp) => rp.permission.module),
  );
  return (
    [...modules]
      .map((m) => PERMISSION_MODULE_LABELS[m] ?? m)
      .sort()
      .join(", ") || "—"
  );
}

function ModulePermissionPicker({
  permissions,
  selected,
  onChange,
}: {
  permissions: Permission[];
  selected: Set<string>;
  onChange: (next: Set<string>) => void;
}) {
  const groups = useMemo(
    () =>
      [...groupPermissionsByModule(permissions).entries()].sort(([a], [b]) =>
        (PERMISSION_MODULE_LABELS[a] ?? a).localeCompare(
          PERMISSION_MODULE_LABELS[b] ?? b,
        ),
      ),
    [permissions],
  );

  function applyIds(ids: string[], enabled: boolean) {
    const next = new Set(selected);
    for (const id of ids) {
      if (enabled) next.add(id);
      else next.delete(id);
    }
    onChange(next);
  }

  function toggleShowModule(module: string) {
    const readIds = readPermissionIdsForModule(permissions, module);
    const visible = isModuleVisibleInNav(permissions, selected, module);
    applyIds(readIds, !visible);
  }

  function toggleFullModule(module: string) {
    const ids = permissionIdsForModule(permissions, module);
    const allOn = ids.every((id) => selected.has(id));
    applyIds(ids, !allOn);
  }

  function togglePerm(id: string) {
    const next = new Set(selected);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    onChange(next);
  }

  return (
    <div className="max-h-96 overflow-y-auto rounded-md border p-3 space-y-4">
      {groups.map(([module, perms]) => {
        const readIds = readPermissionIdsForModule(permissions, module);
        const writePerms = perms.filter((p) => p.action !== "read");
        const showInMenu = isModuleVisibleInNav(permissions, selected, module);
        const fullAccess = permissionIdsForModule(permissions, module).every(
          (id) => selected.has(id),
        );

        return (
          <div key={module} className="rounded-md border p-3 bg-muted/30">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
              <span className="font-medium text-sm">
                {PERMISSION_MODULE_LABELS[module] ?? module}
              </span>
              <div className="flex flex-wrap gap-3 text-xs">
                <label className="flex items-center gap-1.5">
                  <input
                    type="checkbox"
                    className="rounded"
                    checked={showInMenu}
                    onChange={() => toggleShowModule(module)}
                  />
                  Show in sidebar
                </label>
                <label className="flex items-center gap-1.5">
                  <input
                    type="checkbox"
                    className="rounded"
                    checked={fullAccess}
                    onChange={() => toggleFullModule(module)}
                  />
                  Full access
                </label>
              </div>
            </div>
            <p className="text-xs text-muted-foreground mb-2">
              Sidebar dikhega jab &quot;read&quot; permissions on hon. Write se
              edit/create bhi milega.
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-1">
              {readIds.map((id) => {
                const p = perms.find((x) => x.id === id)!;
                return (
                  <label
                    key={p.id}
                    className="flex items-center gap-2 text-sm text-muted-foreground"
                  >
                    <input
                      type="checkbox"
                      className="rounded"
                      checked={selected.has(p.id)}
                      onChange={() => togglePerm(p.id)}
                    />
                    <span>View {p.resource}</span>
                  </label>
                );
              })}
              {writePerms.map((p) => (
                <label
                  key={p.id}
                  className="flex items-center gap-2 text-sm text-muted-foreground"
                >
                  <input
                    type="checkbox"
                    className="rounded"
                    checked={selected.has(p.id)}
                    onChange={() => togglePerm(p.id)}
                  />
                  <span>
                    {p.action} {p.resource}
                  </span>
                </label>
              ))}
            </div>
          </div>
        );
      })}
    </div>
  );
}

export default function RolesPage() {
  const [roles, setRoles] = useState<RoleRow[]>([]);
  const [permissions, setPermissions] = useState<Permission[]>([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);

  const [form, setForm] = useState({
    name: "",
    scope: "DEPARTMENT" as RoleScope,
    permissionIds: new Set<string>(),
  });

  async function load() {
    const [r, p] = await Promise.all([
      apiClient.get("/roles") as Promise<RoleRow[]>,
      apiClient.get("/roles/permissions") as Promise<Permission[]>,
    ]);
    setRoles(r);
    setPermissions(p);
  }

  useEffect(() => {
    load().catch(() => setError("Failed to load roles"));
  }, []);

  function resetForm() {
    setForm({ name: "", scope: "DEPARTMENT", permissionIds: new Set() });
    setEditingId(null);
    setError("");
  }

  function startEdit(role: RoleRow) {
    setEditingId(role.id);
    setForm({
      name: role.name,
      scope: role.scope,
      permissionIds: new Set(
        role.rolePermissions.map((rp) => rp.permission.id),
      ),
    });
    setError("");
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!form.name.trim()) {
      setError("Role name is required");
      return;
    }

    setLoading(true);
    setError("");
    const payload = {
      name: form.name.trim(),
      scope: form.scope,
      permissionIds: [...form.permissionIds],
    };

    try {
      if (editingId) {
        await apiClient.patch(`/roles/${editingId}`, payload);
      } else {
        await apiClient.post("/roles", payload);
      }
      resetForm();
      await load();
    } catch {
      setError(editingId ? "Could not update role" : "Could not create role");
    } finally {
      setLoading(false);
    }
  }

  async function handleDelete(role: RoleRow) {
    if (
      !confirm(
        `Delete role "${role.name}"? Users on this role must be reassigned first.`,
      )
    ) {
      return;
    }
    setError("");
    try {
      await apiClient.delete(`/roles/${role.id}`);
      if (editingId === role.id) resetForm();
      await load();
    } catch {
      setError("Delete failed — role may still be assigned to users");
    }
  }

  return (
    <AppShell>
      <div className="max-w-5xl mx-auto space-y-6">
        <div>
          <h1 className="text-2xl font-bold">Roles</h1>
          <p className="text-sm text-muted-foreground mt-1">
            Har role ke liye choose karo kaunse modules sidebar me dikhenge.
            Plan me jo modules paid hain, woh bhi tenant subscription se check
            hote hain.
          </p>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>{editingId ? "Edit Role" : "Create Role"}</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Role name</Label>
                  <Input
                    placeholder="e.g. Sales Manager"
                    value={form.name}
                    onChange={(e) =>
                      setForm((p) => ({ ...p, name: e.target.value }))
                    }
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label>Scope</Label>
                  <select
                    className="w-full h-10 rounded-md border px-3 bg-background"
                    value={form.scope}
                    onChange={(e) =>
                      setForm((p) => ({
                        ...p,
                        scope: e.target.value as RoleScope,
                      }))
                    }
                  >
                    {SCOPES.map((s) => (
                      <option key={s.value} value={s.value}>
                        {s.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="space-y-2">
                <Label>Module access</Label>
                <ModulePermissionPicker
                  permissions={permissions}
                  selected={form.permissionIds}
                  onChange={(permissionIds) =>
                    setForm((p) => ({ ...p, permissionIds }))
                  }
                />
              </div>

              {error && <p className="text-sm text-destructive">{error}</p>}

              <div className="flex gap-2">
                <Button type="submit" disabled={loading}>
                  {loading
                    ? "Saving..."
                    : editingId
                      ? "Update Role"
                      : "Create Role"}
                </Button>
                {editingId && (
                  <Button type="button" variant="outline" onClick={resetForm}>
                    Cancel
                  </Button>
                )}
              </div>
            </form>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>All Roles ({roles.length})</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b text-left text-muted-foreground">
                    <th className="pb-2 pr-4">Name</th>
                    <th className="pb-2 pr-4">Scope</th>
                    <th className="pb-2 pr-4">Modules</th>
                    <th className="pb-2 pr-4">Users</th>
                    <th className="pb-2">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {roles.map((role) => (
                    <tr key={role.id} className="border-b last:border-0">
                      <td className="py-3 pr-4">
                        <span className="font-medium">{role.name}</span>
                        {role.isSystem && (
                          <span className="ml-2 text-xs rounded bg-muted px-1.5 py-0.5">
                            System
                          </span>
                        )}
                      </td>
                      <td className="py-3 pr-4 capitalize">
                        {role.scope.toLowerCase()}
                      </td>
                      <td className="py-3 pr-4 text-xs">
                        {modulesLabelForRole(role)}
                      </td>
                      <td className="py-3 pr-4">{role._count.users}</td>
                      <td className="py-3">
                        {!role.isSystem ? (
                          <div className="flex gap-2">
                            <Button
                              type="button"
                              size="sm"
                              variant="outline"
                              onClick={() => startEdit(role)}
                            >
                              Edit
                            </Button>
                            <Button
                              type="button"
                              size="sm"
                              variant="destructive"
                              onClick={() => handleDelete(role)}
                            >
                              Delete
                            </Button>
                          </div>
                        ) : (
                          <span className="text-muted-foreground">—</span>
                        )}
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
