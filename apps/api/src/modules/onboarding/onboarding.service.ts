import { Injectable } from "@nestjs/common";
import { Prisma } from "@prisma/client";
import { PrismaService } from "../../prisma/prisma.service";
import { UsersService } from "../users/users.service";

export const ONBOARDING_STEPS = [
  "profile",
  "branch",
  "team",
  "modules",
  "billing",
] as const;

export type OnboardingStep = (typeof ONBOARDING_STEPS)[number];

type OnboardingState = {
  profile: boolean;
  branch: boolean;
  team: boolean;
  modules: boolean;
  billing: boolean;
  completedAt?: string;
};

const DEFAULT_STATE: OnboardingState = {
  profile: false,
  branch: false,
  team: false,
  modules: false,
  billing: false,
};

@Injectable()
export class OnboardingService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly usersService: UsersService,
  ) {}

  private parseSettings(settings: unknown): Record<string, unknown> {
    if (settings && typeof settings === "object" && !Array.isArray(settings)) {
      return settings as Record<string, unknown>;
    }
    return {};
  }

  private getState(settings: unknown): OnboardingState {
    const root = this.parseSettings(settings);
    const onboarding = root.onboarding;
    if (onboarding && typeof onboarding === "object") {
      return { ...DEFAULT_STATE, ...(onboarding as OnboardingState) };
    }
    return { ...DEFAULT_STATE };
  }

  async getStatus(tenantId: string) {
    const tenant = await this.prisma.tenant.findUnique({
      where: { id: tenantId },
      include: {
        branches: { take: 1 },
        users: { take: 5 },
        subscriptions: {
          where: { status: { in: ["TRIAL", "ACTIVE"] } },
          include: { plan: true, modules: { include: { module: true } } },
          take: 1,
          orderBy: { createdAt: "desc" },
        },
      },
    });
    if (!tenant) throw new Error("Tenant not found");

    const state = this.getState(tenant.settings);
    const completed = ONBOARDING_STEPS.filter((s) => state[s]).length;
    const sub = tenant.subscriptions[0];

    return {
      steps: ONBOARDING_STEPS.map((step) => ({
        id: step,
        completed: state[step],
        label: this.stepLabel(step),
      })),
      progress: Math.round((completed / ONBOARDING_STEPS.length) * 100),
      isComplete: !!state.completedAt || completed === ONBOARDING_STEPS.length,
      completedAt: state.completedAt ?? null,
      tenant: {
        name: tenant.name,
        slug: tenant.slug,
        contactEmail: tenant.contactEmail,
      },
      branch: tenant.branches[0] ?? null,
      teamCount: tenant.users.length,
      modules: sub?.modules.map((m) => m.module.code) ?? [],
      plan: sub?.plan ?? null,
    };
  }

  async completeStep(
    tenantId: string,
    step: OnboardingStep,
    data?: Record<string, unknown>,
  ) {
    const tenant = await this.prisma.tenant.findUnique({
      where: { id: tenantId },
    });
    if (!tenant) throw new Error("Tenant not found");

    const settings = this.parseSettings(tenant.settings);
    const state = this.getState(tenant.settings);
    state[step] = true;

    if (step === "profile" && data) {
      await this.prisma.tenant.update({
        where: { id: tenantId },
        data: {
          name: (data.companyName as string) ?? tenant.name,
          contactEmail: (data.contactEmail as string) ?? tenant.contactEmail,
          contactPhone: (data.contactPhone as string) ?? tenant.contactPhone,
        },
      });
    }

    if (step === "branch") {
      const branch = await this.prisma.branch.findFirst({
        where: { tenantId, isHeadOffice: true },
      });
      if (branch && data?.branchName) {
        await this.prisma.branch.update({
          where: { id: branch.id },
          data: { name: data.branchName as string },
        });
      }
    }

    let temporaryPassword: string | undefined;

    if (step === "team" && data?.email && data.email !== "skip") {
      const employeeRole = await this.prisma.role.findFirst({
        where: { tenantId, slug: "employee" },
      });
      if (employeeRole) {
        const invited = await this.usersService.invite(tenantId, {
          email: data.email as string,
          firstName: (data.firstName as string) || "Team",
          lastName: (data.lastName as string) || "Member",
          roleId: (data.roleId as string) || employeeRole.id,
        });
        temporaryPassword = invited.temporaryPassword;
      }
      state.team = true;
    } else if (step === "team") {
      state.team = true;
    }

    const allDone = ONBOARDING_STEPS.every((s) => state[s]);
    if (allDone) {
      state.completedAt = new Date().toISOString();
    }

    settings.onboarding = state;
    await this.prisma.tenant.update({
      where: { id: tenantId },
      data: { settings: settings as Prisma.InputJsonValue },
    });

    const status = await this.getStatus(tenantId);
    return temporaryPassword ? { ...status, temporaryPassword } : status;
  }

  private stepLabel(step: OnboardingStep) {
    const labels: Record<OnboardingStep, string> = {
      profile: "Company profile",
      branch: "Head office branch",
      team: "Invite your team",
      modules: "Review modules",
      billing: "Choose a plan",
    };
    return labels[step];
  }
}
