"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { apiClient } from "@/lib/api-client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { useDispatch } from "react-redux";
import { setUser } from "@/store/auth.slice";
import { setTenant, setModules } from "@/store/tenant.slice";
import { ClientOnly } from "@/components/client-only";
import { AuthFormSkeleton } from "@/components/auth-form-skeleton";

export default function LoginPage() {
  const router = useRouter();
  const dispatch = useDispatch();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [tenantSlug, setTenantSlug] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError("");
    try {
      const data = (await apiClient.post("/auth/login", {
        email,
        password,
        tenantSlug,
      })) as {
        requiresMfa?: boolean;
        mfaToken?: string;
        accessToken?: string;
        refreshToken?: string;
        user?: {
          id: string;
          email: string;
          role: string;
          permissions: string[];
        };
        tenant?: { id: string; slug: string; name: string; modules: string[] };
      };
      if (data.requiresMfa) {
        router.push(`/mfa?token=${data.mfaToken}`);
        return;
      }
      localStorage.setItem("accessToken", data.accessToken!);
      localStorage.setItem("refreshToken", data.refreshToken!);
      localStorage.setItem("tenantSlug", tenantSlug);
      dispatch(
        setUser({
          id: data.user!.id,
          email: data.user!.email,
          role: data.user!.role,
          permissions: data.user!.permissions,
        }),
      );
      dispatch(
        setTenant({
          id: data.tenant!.id,
          slug: data.tenant!.slug,
          name: data.tenant!.name,
        }),
      );
      dispatch(setModules(data.tenant!.modules));
      router.push("/dashboard");
    } catch {
      setError("Invalid credentials. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-50 to-blue-50 dark:from-slate-950 dark:to-slate-900 p-4">
      <Card className="w-full max-w-md">
        <CardHeader className="text-center">
          <CardTitle className="text-3xl">ERPFlow</CardTitle>
          <CardDescription>Sign in to your workspace</CardDescription>
        </CardHeader>
        <CardContent>
          <ClientOnly fallback={<AuthFormSkeleton fields={3} />}>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="tenant">Workspace</Label>
                <Input
                  id="tenant"
                  name="tenant"
                  autoComplete="organization"
                  value={tenantSlug}
                  onChange={(e) => setTenantSlug(e.target.value)}
                  placeholder="your-company"
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="email">Email</Label>
                <Input
                  id="email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="password">Password</Label>
                <Input
                  id="password"
                  name="password"
                  type="password"
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                />
              </div>
              {error && <p className="text-sm text-destructive">{error}</p>}
              <Button type="submit" className="w-full" disabled={loading}>
                {loading ? "Signing in..." : "Sign In"}
              </Button>
              <p className="text-center text-sm text-muted-foreground">
                New company?{" "}
                <Link href="/register" className="text-primary hover:underline">
                  Register
                </Link>
              </p>
            </form>
          </ClientOnly>
        </CardContent>
      </Card>
    </div>
  );
}
