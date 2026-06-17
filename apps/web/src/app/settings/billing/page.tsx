"use client";

import { useEffect, useState } from "react";
import { AppShell } from "@/components/app-shell";
import { apiClient } from "@/lib/api-client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

type Plan = {
  id: string;
  code: string;
  name: string;
  billingCycle: string;
  basePrice: string;
};
type Payment = {
  id: string;
  amount: string;
  provider: string;
  status: string;
  createdAt: string;
};

type Sub = {
  status?: string;
  trialEndsAt?: string;
  plan?: { name?: string; maxUsers?: number; maxBranches?: number };
  modules?: { module: { code: string; name: string } }[];
};

export default function BillingPage() {
  const [sub, setSub] = useState<Sub | null>(null);
  const [plans, setPlans] = useState<Plan[]>([]);
  const [payments, setPayments] = useState<Payment[]>([]);
  const [checkoutMsg, setCheckoutMsg] = useState("");

  async function load() {
    const [s, p, pay] = await Promise.all([
      apiClient.get("/subscription/me"),
      apiClient.get<Plan[]>("/subscription/plans"),
      apiClient.get<Payment[]>("/billing/payments").catch(() => []),
    ]);
    setSub(s as Sub);
    setPlans(p.filter((pl) => pl.billingCycle !== "TRIAL"));
    setPayments(pay as Payment[]);
  }

  useEffect(() => {
    load().catch(() => {});
  }, []);

  async function checkout(planCode: string, provider: "STRIPE" | "RAZORPAY") {
    setCheckoutMsg("");
    const session = await apiClient.post<{
      sessionId: string;
      checkoutUrl: string;
      mock: boolean;
      plan: { name: string };
    }>("/billing/checkout", { planCode, provider });
    if (session.mock) {
      await apiClient.post("/billing/checkout/mock-complete", {
        sessionId: session.sessionId,
        provider,
      });
      setCheckoutMsg(`Upgraded to ${session.plan.name} via ${provider} (mock)`);
      await load();
    } else {
      window.open(session.checkoutUrl, "_blank");
      setCheckoutMsg(`Redirected to ${provider} checkout`);
    }
  }

  return (
    <AppShell>
      <div className="max-w-3xl mx-auto space-y-6">
        <h1 className="text-2xl font-bold">Billing & Subscription</h1>
        {checkoutMsg && (
          <p className="text-sm text-green-600 dark:text-green-400">
            {checkoutMsg}
          </p>
        )}
        <Card>
          <CardHeader>
            <CardTitle>Current Plan</CardTitle>
          </CardHeader>
          <CardContent>
            {sub ? (
              <dl className="grid grid-cols-2 gap-2 text-sm">
                <dt className="text-muted-foreground">Status</dt>
                <dd>{sub.status ?? "—"}</dd>
                <dt className="text-muted-foreground">Plan</dt>
                <dd>{sub.plan?.name ?? "—"}</dd>
                <dt className="text-muted-foreground">Trial ends</dt>
                <dd>{String(sub.trialEndsAt ?? "—").slice(0, 10)}</dd>
                <dt className="text-muted-foreground">User limit</dt>
                <dd>{sub.plan?.maxUsers ?? "—"}</dd>
                <dt className="text-muted-foreground">Branch limit</dt>
                <dd>{sub.plan?.maxBranches ?? "—"}</dd>
              </dl>
            ) : (
              <p className="text-muted-foreground">Loading...</p>
            )}
          </CardContent>
        </Card>
        {sub?.modules && sub.modules.length > 0 && (
          <Card>
            <CardHeader>
              <CardTitle>Modules in your plan</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground mb-3">
                These modules are enabled for your tenant. Role permissions
                control which users see them in the sidebar.
              </p>
              <div className="flex flex-wrap gap-2">
                {sub.modules.map((m) => (
                  <span
                    key={m.module.code}
                    className="text-xs bg-primary/10 text-primary px-2.5 py-1 rounded-full"
                  >
                    {m.module.name}
                  </span>
                ))}
              </div>
            </CardContent>
          </Card>
        )}
        <Card>
          <CardHeader>
            <CardTitle>Upgrade Plan</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {plans.map((p) => (
              <div
                key={p.id}
                className="flex flex-wrap items-center justify-between gap-2 border-b pb-3 last:border-0"
              >
                <div>
                  <p className="font-medium">{p.name}</p>
                  <p className="text-sm text-muted-foreground">
                    {p.billingCycle} — ₹{p.basePrice}
                  </p>
                </div>
                <div className="flex gap-2">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => checkout(p.code, "STRIPE")}
                  >
                    Stripe
                  </Button>
                  <Button
                    size="sm"
                    onClick={() => checkout(p.code, "RAZORPAY")}
                  >
                    Razorpay
                  </Button>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
        {payments.length > 0 && (
          <Card>
            <CardHeader>
              <CardTitle>Payment History</CardTitle>
            </CardHeader>
            <CardContent>
              <ul className="text-sm space-y-2">
                {payments.map((pay) => (
                  <li key={pay.id} className="flex justify-between">
                    <span>
                      {pay.provider} — {pay.status}
                    </span>
                    <span>₹{pay.amount}</span>
                  </li>
                ))}
              </ul>
            </CardContent>
          </Card>
        )}
      </div>
    </AppShell>
  );
}
