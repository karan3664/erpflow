"use client";

import { useEffect, useState } from "react";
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

interface Plan {
  code: string;
  name: string;
  billingCycle: string;
  basePrice: string;
}

function sanitizeSlug(value: string) {
  return value.toLowerCase().replace(/[^a-z0-9-]/g, "");
}

function registrationErrorMessage(err: unknown): string {
  if (typeof err === "object" && err !== null && "response" in err) {
    const response = (
      err as {
        response?: { data?: { message?: string | string[] }; status?: number };
      }
    ).response;
    if (!response) {
      return "Cannot reach the API. Start the server on port 4000 and try again.";
    }
    const message = response.data?.message;
    if (Array.isArray(message)) return message.join(". ");
    if (typeof message === "string") return message;
    if (response.status === 409)
      return "Workspace URL is already taken. Try another slug.";
  }
  return "Registration failed. Check your details and try again.";
}

export default function RegisterPage() {
  const router = useRouter();
  const dispatch = useDispatch();
  const [plans, setPlans] = useState<Plan[]>([]);
  const [form, setForm] = useState({
    companyName: "",
    slug: "",
    email: "",
    password: "",
    firstName: "",
    lastName: "",
    planCode: "trial",
  });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    apiClient
      .get<Plan[]>("/auth/plans")
      .then(setPlans)
      .catch(() => {});
  }, []);

  function update(field: string, value: string) {
    setForm((prev) => ({ ...prev, [field]: value }));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError("");
    try {
      const payload = { ...form, slug: sanitizeSlug(form.slug) };
      const data = (await apiClient.post("/auth/register", payload)) as {
        accessToken: string;
        refreshToken: string;
        user: {
          id: string;
          email: string;
          role: string;
          permissions: string[];
        };
        tenant: { id: string; slug: string; name: string; modules: string[] };
      };
      localStorage.setItem("accessToken", data.accessToken);
      localStorage.setItem("refreshToken", data.refreshToken);
      localStorage.setItem("tenantSlug", data.tenant.slug);
      dispatch(
        setUser({
          id: data.user.id,
          email: data.user.email,
          role: data.user.role,
          permissions: data.user.permissions,
        }),
      );
      dispatch(
        setTenant({
          id: data.tenant.id,
          slug: data.tenant.slug,
          name: data.tenant.name,
        }),
      );
      dispatch(setModules(data.tenant.modules));
      router.push("/onboarding");
    } catch (err) {
      setError(registrationErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-50 to-blue-50 dark:from-slate-950 dark:to-slate-900 p-4">
      <Card className="w-full max-w-lg">
        <CardHeader className="text-center">
          <CardTitle className="text-2xl">ERPFlow SaaS</CardTitle>
          <CardDescription>
            Create your workspace — 14-day free trial
          </CardDescription>
        </CardHeader>
        <CardContent>
          <ClientOnly fallback={<AuthFormSkeleton fields={6} />}>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-2">
                <Label>Company Name</Label>
                <Input
                  value={form.companyName}
                  onChange={(e) => update("companyName", e.target.value)}
                  required
                />
              </div>
              <div className="space-y-2">
                <Label>Workspace URL</Label>
                <Input
                  value={form.slug}
                  onChange={(e) => update("slug", sanitizeSlug(e.target.value))}
                  placeholder="acme-corp"
                  pattern="[a-z0-9-]+"
                  title="Lowercase letters, numbers, and hyphens only"
                  required
                />
                <p className="text-xs text-muted-foreground">
                  Letters, numbers, and hyphens only (e.g. karandigitallabs)
                </p>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>First Name</Label>
                  <Input
                    value={form.firstName}
                    onChange={(e) => update("firstName", e.target.value)}
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label>Last Name</Label>
                  <Input
                    value={form.lastName}
                    onChange={(e) => update("lastName", e.target.value)}
                    required
                  />
                </div>
              </div>
              <div className="space-y-2">
                <Label>Email</Label>
                <Input
                  type="email"
                  value={form.email}
                  onChange={(e) => update("email", e.target.value)}
                  required
                />
              </div>
              <div className="space-y-2">
                <Label>Password</Label>
                <Input
                  type="password"
                  value={form.password}
                  onChange={(e) => update("password", e.target.value)}
                  minLength={8}
                  required
                />
              </div>
              <div className="space-y-2">
                <Label>Plan</Label>
                <select
                  className="w-full h-10 rounded-md border px-3 bg-background"
                  value={form.planCode}
                  onChange={(e) => update("planCode", e.target.value)}
                >
                  {plans.map((p) => (
                    <option key={p.code} value={p.code}>
                      {p.name} ({p.billingCycle})
                    </option>
                  ))}
                  {!plans.length && <option value="trial">Free Trial</option>}
                </select>
              </div>
              {error && <p className="text-sm text-destructive">{error}</p>}
              <Button type="submit" className="w-full" disabled={loading}>
                {loading ? "Creating..." : "Create Workspace"}
              </Button>
              <p className="text-center text-sm text-muted-foreground">
                Already have an account?{" "}
                <Link href="/login" className="text-primary hover:underline">
                  Sign in
                </Link>
              </p>
            </form>
          </ClientOnly>
        </CardContent>
      </Card>
    </div>
  );
}
