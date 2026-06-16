"use client";

import { useAuth } from "./use-auth";

export function usePermission(permission: string): boolean {
  const { user } = useAuth();
  if (!user) return false;
  return (
    user.permissions.includes(permission) || user.permissions.includes("*")
  );
}

export function usePermissions(permissions: string[]): boolean {
  return permissions.every((p) => usePermission(p));
}
