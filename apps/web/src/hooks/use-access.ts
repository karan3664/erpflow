"use client";

import { useMemo } from "react";
import {
  canAccessNavRule,
  canAccessPath as checkPath,
  type AccessContext,
  type NavAccessRule,
} from "@nexera/shared";
import { useAuth, useSubscription } from "./use-auth";

export function useAccess(): AccessContext & {
  canAccessRule: (rule: NavAccessRule) => boolean;
  canAccessPath: (pathname: string) => boolean;
} {
  const { user } = useAuth();
  const { modules } = useSubscription();

  const permissions = user?.permissions ?? [];

  const ctx = useMemo<AccessContext>(
    () => ({ modules, permissions }),
    [modules, permissions],
  );

  return {
    ...ctx,
    canAccessRule: (rule) => canAccessNavRule(rule, ctx),
    canAccessPath: (pathname) => checkPath(pathname, ctx),
  };
}
