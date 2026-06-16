"use client";

import { useSelector } from "react-redux";
import { RootState } from "@/store";

export function useAuth() {
  const auth = useSelector((state: RootState) => state.auth);
  return auth;
}

export function useSubscription() {
  const modules = useSelector((state: RootState) => state.tenant.modules);
  const hasModule = (code: string) => modules.includes(code);
  return { modules, hasModule };
}
