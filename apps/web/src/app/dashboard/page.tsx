"use client";

import { useAuth, useSubscription } from "@/hooks/use-auth";
import { useSearchParams } from "next/navigation";
import { AppShell } from "@/components/app-shell";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export default function DashboardPage() {
  const { user } = useAuth();
  const { modules } = useSubscription();
  const searchParams = useSearchParams();
  const denied = searchParams.get("denied") === "1";

  return (
    <AppShell>
      <div className="max-w-6xl mx-auto space-y-6">
        <h1 className="text-2xl font-bold">Dashboard</h1>
        {denied && (
          <p className="text-sm text-amber-700 bg-amber-50 border border-amber-200 rounded-md px-4 py-3">
            Aapke role ke paas us page ka access nahi hai. Sidebar me sirf
            allowed modules dikhenge.
          </p>
        )}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Card>
            <CardHeader>
              <CardTitle className="text-sm text-muted-foreground">
                Role
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-xl font-semibold capitalize">
                {user?.role?.replace("-", " ") ?? "—"}
              </p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle className="text-sm text-muted-foreground">
                Active Modules
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-xl font-semibold">
                {modules.length || "Trial"}
              </p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle className="text-sm text-muted-foreground">
                Platform
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-xl font-semibold text-green-600">
                v1.0 · 8/8 phases
              </p>
            </CardContent>
          </Card>
        </div>
        <Card>
          <CardHeader>
            <CardTitle>Subscribed Modules</CardTitle>
          </CardHeader>
          <CardContent>
            {modules.length ? (
              <div className="flex flex-wrap gap-2">
                {modules.map((m) => (
                  <span
                    key={m}
                    className="px-3 py-1 bg-primary/10 text-primary rounded-full text-sm"
                  >
                    {m}
                  </span>
                ))}
              </div>
            ) : (
              <p className="text-muted-foreground">
                Trial plan — upgrade to unlock modules.
              </p>
            )}
          </CardContent>
        </Card>
      </div>
    </AppShell>
  );
}
