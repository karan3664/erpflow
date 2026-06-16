"use client";

import { useAuth, useSubscription } from "@/hooks/use-auth";
import { AppShell } from "@/components/app-shell";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export default function DashboardPage() {
  const { user } = useAuth();
  const { modules } = useSubscription();

  return (
    <AppShell>
      <div className="max-w-6xl mx-auto space-y-6">
        <h1 className="text-2xl font-bold">Dashboard</h1>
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
                Phase 1
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-xl font-semibold text-green-600">Complete</p>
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
