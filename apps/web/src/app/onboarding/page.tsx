"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { AppShell } from "@/components/app-shell";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { apiClient } from "@/lib/api-client";

type Step = {
  id: string;
  completed: boolean;
  label: string;
};

type OnboardingStatus = {
  steps: Step[];
  progress: number;
  isComplete: boolean;
  tenant: { name: string; contactEmail: string };
  modules: string[];
};

const STEP_ORDER = ["profile", "branch", "team", "modules", "billing"];

export default function OnboardingPage() {
  const router = useRouter();
  const [status, setStatus] = useState<OnboardingStatus | null>(null);
  const [stepIndex, setStepIndex] = useState(0);
  const [companyName, setCompanyName] = useState("");
  const [branchName, setBranchName] = useState("Head Office");
  const [inviteEmail, setInviteEmail] = useState("");
  const [inviteFirst, setInviteFirst] = useState("");
  const [inviteLast, setInviteLast] = useState("");
  const [teamMsg, setTeamMsg] = useState("");
  const [loading, setLoading] = useState(false);

  const currentStep = STEP_ORDER[stepIndex] ?? "profile";

  async function load() {
    const s = await apiClient.get<OnboardingStatus>("/onboarding");
    setStatus(s);
    setCompanyName(s.tenant.name);
    const firstIncomplete = STEP_ORDER.findIndex(
      (id) => !s.steps.find((x) => x.id === id)?.completed,
    );
    if (firstIncomplete >= 0) setStepIndex(firstIncomplete);
    if (s.isComplete) router.push("/dashboard");
  }

  useEffect(() => {
    load().catch(() => router.push("/login"));
  }, [router]);

  async function completeStep(data?: Record<string, string>) {
    setLoading(true);
    try {
      await apiClient.patch(`/onboarding/steps/${currentStep}`, data ?? {});
      const s = await apiClient.get<OnboardingStatus>("/onboarding");
      setStatus(s);
      if (s.isComplete) {
        router.push("/dashboard");
        return;
      }
      setStepIndex((i) => Math.min(i + 1, STEP_ORDER.length - 1));
    } finally {
      setLoading(false);
    }
  }

  if (!status) {
    return (
      <AppShell>
        <p className="p-8">Loading onboarding...</p>
      </AppShell>
    );
  }

  return (
    <AppShell>
      <div className="max-w-2xl mx-auto space-y-6">
        <div>
          <h1 className="text-2xl font-bold">Welcome to ERPFlow</h1>
          <p className="text-muted-foreground">
            Complete setup in a few steps ({status.progress}% done)
          </p>
          <div className="mt-2 h-2 bg-muted rounded-full overflow-hidden">
            <div
              className="h-full bg-primary transition-all"
              style={{ width: `${status.progress}%` }}
            />
          </div>
        </div>

        <div className="flex gap-2 flex-wrap">
          {status.steps.map((s, i) => (
            <button
              key={s.id}
              type="button"
              onClick={() => setStepIndex(i)}
              className={`text-xs px-3 py-1 rounded-full border ${
                s.completed
                  ? "bg-primary/10 border-primary text-primary"
                  : i === stepIndex
                    ? "border-foreground"
                    : "border-muted"
              }`}
            >
              {s.completed ? "✓ " : ""}
              {s.label}
            </button>
          ))}
        </div>

        <Card>
          <CardHeader>
            <CardTitle>
              Step {stepIndex + 1}:{" "}
              {status.steps.find((s) => s.id === currentStep)?.label}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {currentStep === "profile" && (
              <>
                <div>
                  <Label>Company name</Label>
                  <Input
                    value={companyName}
                    onChange={(e) => setCompanyName(e.target.value)}
                  />
                </div>
                <Button
                  disabled={loading}
                  onClick={() =>
                    completeStep({
                      companyName,
                      contactEmail: status.tenant.contactEmail,
                    })
                  }
                >
                  Save & continue
                </Button>
              </>
            )}
            {currentStep === "branch" && (
              <>
                <div>
                  <Label>Head office name</Label>
                  <Input
                    value={branchName}
                    onChange={(e) => setBranchName(e.target.value)}
                  />
                </div>
                <Button
                  disabled={loading}
                  onClick={() => completeStep({ branchName })}
                >
                  Confirm branch
                </Button>
              </>
            )}
            {currentStep === "team" && (
              <>
                <p className="text-sm text-muted-foreground">
                  Add a colleague now or skip — you can always invite from{" "}
                  <strong>Settings → Users</strong>.
                </p>
                <div>
                  <Label>Email</Label>
                  <Input
                    type="email"
                    placeholder="colleague@company.com"
                    value={inviteEmail}
                    onChange={(e) => setInviteEmail(e.target.value)}
                  />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label>First name</Label>
                    <Input
                      value={inviteFirst}
                      onChange={(e) => setInviteFirst(e.target.value)}
                    />
                  </div>
                  <div>
                    <Label>Last name</Label>
                    <Input
                      value={inviteLast}
                      onChange={(e) => setInviteLast(e.target.value)}
                    />
                  </div>
                </div>
                {teamMsg && <p className="text-sm text-green-600">{teamMsg}</p>}
                <div className="flex gap-2">
                  <Button
                    disabled={loading}
                    onClick={async () => {
                      if (!inviteEmail) {
                        await completeStep({ email: "skip" });
                        return;
                      }
                      setLoading(true);
                      try {
                        const res = (await apiClient.patch(
                          `/onboarding/steps/team`,
                          {
                            email: inviteEmail,
                            firstName: inviteFirst,
                            lastName: inviteLast,
                          },
                        )) as { temporaryPassword?: string };
                        setTeamMsg(
                          res && "temporaryPassword" in res
                            ? `User created. Temp password: ${(res as { temporaryPassword: string }).temporaryPassword}`
                            : "Teammate added.",
                        );
                        await load();
                        setStepIndex((i) =>
                          Math.min(i + 1, STEP_ORDER.length - 1),
                        );
                      } finally {
                        setLoading(false);
                      }
                    }}
                  >
                    {inviteEmail ? "Add teammate & continue" : "Skip for now"}
                  </Button>
                </div>
              </>
            )}
            {currentStep === "modules" && (
              <>
                <p className="text-sm text-muted-foreground">
                  Your plan includes: {status.modules.join(", ") || "—"}
                </p>
                <Button disabled={loading} onClick={() => completeStep()}>
                  Looks good
                </Button>
              </>
            )}
            {currentStep === "billing" && (
              <>
                <p className="text-sm text-muted-foreground">
                  You&apos;re on a free trial. Upgrade anytime from Billing
                  settings.
                </p>
                <div className="flex gap-2">
                  <Button
                    variant="outline"
                    onClick={() => router.push("/settings/billing")}
                  >
                    View plans
                  </Button>
                  <Button disabled={loading} onClick={() => completeStep()}>
                    Finish setup
                  </Button>
                </div>
              </>
            )}
          </CardContent>
        </Card>
      </div>
    </AppShell>
  );
}
