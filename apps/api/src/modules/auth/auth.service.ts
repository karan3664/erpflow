import {
  Injectable,
  UnauthorizedException,
  ForbiddenException,
  ConflictException,
  BadRequestException,
} from "@nestjs/common";
import { JwtService } from "@nestjs/jwt";
import { ConfigService } from "@nestjs/config";
import * as bcrypt from "bcrypt";
import * as speakeasy from "speakeasy";
import { randomUUID } from "crypto";
import { PrismaService } from "../../prisma/prisma.service";
import { SubscriptionService } from "../subscription/subscription.service";
import { TenantSetupService } from "../tenant/tenant-setup.service";
import { AuditService } from "../audit/audit.service";

export interface JwtPayload {
  sub: string;
  email: string;
  tenantId?: string;
  role: string;
  type: "access" | "refresh" | "mfa" | "platform";
}

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwtService: JwtService,
    private readonly config: ConfigService,
    private readonly subscriptionService: SubscriptionService,
    private readonly tenantSetup: TenantSetupService,
    private readonly audit: AuditService,
  ) {}

  async getPlans() {
    return this.prisma.plan.findMany({
      where: { isActive: true },
      select: {
        id: true,
        code: true,
        name: true,
        billingCycle: true,
        basePrice: true,
        trialDays: true,
        maxUsers: true,
      },
    });
  }

  async register(dto: {
    companyName: string;
    slug: string;
    email: string;
    password: string;
    firstName: string;
    lastName: string;
    planCode?: string;
  }) {
    const existing = await this.prisma.tenant.findUnique({
      where: { slug: dto.slug },
    });
    if (existing) throw new ConflictException("Workspace slug already taken");

    const plan = await this.prisma.plan.findFirst({
      where: { code: dto.planCode ?? "trial", isActive: true },
    });
    if (!plan) throw new BadRequestException("Invalid plan");

    const passwordHash = await bcrypt.hash(dto.password, 12);

    const tenant = await this.prisma.tenant.create({
      data: {
        name: dto.companyName,
        slug: dto.slug,
        contactEmail: dto.email,
        branding: { create: { brandName: dto.companyName } },
      },
    });

    const adminRoleId = await this.tenantSetup.setupTenant(tenant.id);

    const user = await this.prisma.user.create({
      data: {
        tenantId: tenant.id,
        email: dto.email,
        passwordHash,
        firstName: dto.firstName,
        lastName: dto.lastName,
        roleId: adminRoleId,
      },
      include: {
        role: {
          include: { rolePermissions: { include: { permission: true } } },
        },
      },
    });

    const trialEndsAt = new Date();
    trialEndsAt.setDate(trialEndsAt.getDate() + plan.trialDays);

    const subscription = await this.prisma.subscription.create({
      data: {
        tenantId: tenant.id,
        planId: plan.id,
        status: "TRIAL",
        startsAt: new Date(),
        trialEndsAt,
        endsAt: trialEndsAt,
        currentUsers: 1,
        currentBranches: 1,
      },
    });

    const planModules = await this.prisma.planModule.findMany({
      where: { planId: plan.id },
    });
    if (planModules.length) {
      await this.prisma.subscriptionModule.createMany({
        data: planModules.map((pm) => ({
          subscriptionId: subscription.id,
          moduleId: pm.moduleId,
        })),
        skipDuplicates: true,
      });
    }

    await this.audit.log({
      actorId: user.id,
      actorType: "TENANT",
      tenantId: tenant.id,
      action: "TENANT_REGISTER",
      resource: "tenant",
      resourceId: tenant.id,
    });

    return this.generateTokens(user, tenant);
  }

  async login(email: string, password: string, tenantSlug: string) {
    const tenant = await this.prisma.tenant.findUnique({
      where: { slug: tenantSlug },
    });
    if (!tenant || tenant.status === "DELETED") {
      throw new UnauthorizedException("Invalid credentials");
    }

    if (tenant.status === "SUSPENDED" || tenant.status === "EXPIRED") {
      throw new ForbiddenException({
        code: "TENANT_SUSPENDED",
        message: "Workspace suspended or expired",
      });
    }

    const user = await this.prisma.user.findUnique({
      where: { tenantId_email: { tenantId: tenant.id, email } },
      include: {
        role: {
          include: { rolePermissions: { include: { permission: true } } },
        },
      },
    });

    if (!user || user.status !== "ACTIVE") {
      throw new UnauthorizedException("Invalid credentials");
    }

    const valid = await bcrypt.compare(password, user.passwordHash);
    if (!valid) throw new UnauthorizedException("Invalid credentials");

    const sub = await this.subscriptionService.getActiveSubscription(tenant.id);
    if (!sub) {
      throw new ForbiddenException({
        code: "SUBSCRIPTION_EXPIRED",
        message: "Subscription expired",
      });
    }

    if (user.mfaEnabled) {
      const mfaToken = this.jwtService.sign(
        { sub: user.id, type: "mfa", tenantId: tenant.id },
        { secret: this.config.get("JWT_SECRET"), expiresIn: "5m" },
      );
      return { requiresMfa: true, mfaToken };
    }

    return this.generateTokens(user, tenant);
  }

  async platformLogin(email: string, password: string) {
    const user = await this.prisma.platformUser.findUnique({
      where: { email },
    });
    if (!user || !user.isActive)
      throw new UnauthorizedException("Invalid credentials");

    const valid = await bcrypt.compare(password, user.passwordHash);
    if (!valid) throw new UnauthorizedException("Invalid credentials");

    const payload: JwtPayload = {
      sub: user.id,
      email: user.email,
      role: user.role,
      type: "platform",
    };

    const accessToken = this.jwtService.sign(payload, {
      secret: this.config.get("JWT_SECRET"),
      expiresIn: this.config.get("JWT_EXPIRES_IN", "15m"),
    });

    await this.prisma.platformUser.update({
      where: { id: user.id },
      data: { lastLoginAt: new Date() },
    });

    return {
      accessToken,
      user: {
        id: user.id,
        email: user.email,
        role: user.role,
        firstName: user.firstName,
        lastName: user.lastName,
      },
    };
  }

  async verifyMfa(mfaToken: string, code: string) {
    const payload = this.jwtService.verify<JwtPayload>(mfaToken, {
      secret: this.config.get("JWT_SECRET"),
    });
    if (payload.type !== "mfa")
      throw new UnauthorizedException("Invalid MFA token");

    const user = await this.prisma.user.findUniqueOrThrow({
      where: { id: payload.sub },
      include: {
        role: {
          include: { rolePermissions: { include: { permission: true } } },
        },
      },
    });
    const tenant = await this.prisma.tenant.findUniqueOrThrow({
      where: { id: payload.tenantId },
    });

    const valid = speakeasy.totp.verify({
      secret: user.mfaSecret!,
      encoding: "base32",
      token: code,
      window: 1,
    });
    if (!valid) throw new UnauthorizedException("Invalid MFA code");

    return this.generateTokens(user, tenant);
  }

  async refresh(refreshToken: string) {
    let payload: JwtPayload;
    try {
      payload = this.jwtService.verify(refreshToken, {
        secret: this.config.get("JWT_REFRESH_SECRET"),
      });
    } catch {
      throw new UnauthorizedException("Invalid refresh token");
    }

    if (payload.type !== "refresh")
      throw new UnauthorizedException("Invalid refresh token");

    const session = await this.prisma.userSession.findUnique({
      where: { refreshToken },
    });
    if (!session || session.expiresAt < new Date()) {
      throw new UnauthorizedException("Session expired");
    }

    const accessToken = this.jwtService.sign(
      {
        sub: payload.sub,
        email: payload.email,
        tenantId: payload.tenantId,
        role: payload.role,
        type: "access",
      },
      {
        secret: this.config.get("JWT_SECRET"),
        expiresIn: this.config.get("JWT_EXPIRES_IN", "15m"),
      },
    );

    return { accessToken };
  }

  async logout(refreshToken: string) {
    await this.prisma.userSession.deleteMany({ where: { refreshToken } });
    return { success: true };
  }

  async getSessions(userId: string, tenantId: string) {
    return this.prisma.userSession.findMany({
      where: { userId, tenantId },
      select: {
        id: true,
        deviceInfo: true,
        ipAddress: true,
        createdAt: true,
        expiresAt: true,
      },
      orderBy: { createdAt: "desc" },
    });
  }

  async revokeSession(sessionId: string, userId: string, tenantId: string) {
    await this.prisma.userSession.deleteMany({
      where: { id: sessionId, userId, tenantId },
    });
  }

  async requestPasswordReset(email: string, tenantSlug: string) {
    const tenant = await this.prisma.tenant.findUnique({
      where: { slug: tenantSlug },
    });
    if (!tenant) return { success: true };

    const user = await this.prisma.user.findUnique({
      where: { tenantId_email: { tenantId: tenant.id, email } },
    });
    if (!user) return { success: true };

    const code = String(Math.floor(100000 + Math.random() * 900000));
    await this.prisma.otpToken.deleteMany({
      where: { email, purpose: "password_reset" },
    });
    await this.prisma.otpToken.create({
      data: {
        email,
        tenantId: tenant.id,
        code,
        purpose: "password_reset",
        expiresAt: new Date(Date.now() + 15 * 60 * 1000),
      },
    });

    if (process.env.NODE_ENV !== "production") {
      console.log(`[dev] Password reset OTP for ${email}: ${code}`);
    }
    return {
      success: true,
      ...(process.env.NODE_ENV !== "production" ? { devCode: code } : {}),
    };
  }

  async resetPassword(
    email: string,
    tenantSlug: string,
    code: string,
    newPassword: string,
  ) {
    const tenant = await this.prisma.tenant.findUnique({
      where: { slug: tenantSlug },
    });
    if (!tenant) throw new BadRequestException("Invalid request");

    const otp = await this.prisma.otpToken.findFirst({
      where: { email, tenantId: tenant.id, purpose: "password_reset", code },
      orderBy: { createdAt: "desc" },
    });
    if (!otp || otp.expiresAt < new Date()) {
      throw new BadRequestException("Invalid or expired code");
    }

    const passwordHash = await bcrypt.hash(newPassword, 12);
    await this.prisma.user.update({
      where: { tenantId_email: { tenantId: tenant.id, email } },
      data: { passwordHash },
    });
    await this.prisma.otpToken.deleteMany({
      where: { email, purpose: "password_reset" },
    });
    await this.prisma.userSession.deleteMany({
      where: { user: { tenantId: tenant.id, email } },
    });

    return { success: true };
  }

  async requestOtpLogin(email: string, tenantSlug: string) {
    const tenant = await this.prisma.tenant.findUnique({
      where: { slug: tenantSlug },
    });
    if (!tenant) return { success: true };

    const user = await this.prisma.user.findUnique({
      where: { tenantId_email: { tenantId: tenant.id, email } },
    });
    if (!user || user.status !== "ACTIVE") return { success: true };

    const code = String(Math.floor(100000 + Math.random() * 900000));
    await this.prisma.otpToken.deleteMany({
      where: { email, purpose: "login" },
    });
    await this.prisma.otpToken.create({
      data: {
        email,
        tenantId: tenant.id,
        code,
        purpose: "login",
        expiresAt: new Date(Date.now() + 10 * 60 * 1000),
      },
    });

    if (process.env.NODE_ENV !== "production") {
      console.log(`[dev] Login OTP for ${email}: ${code}`);
    }
    return {
      success: true,
      ...(process.env.NODE_ENV !== "production" ? { devCode: code } : {}),
    };
  }

  async verifyOtpLogin(email: string, tenantSlug: string, code: string) {
    const tenant = await this.prisma.tenant.findUnique({
      where: { slug: tenantSlug },
    });
    if (!tenant) throw new UnauthorizedException("Invalid credentials");

    const otp = await this.prisma.otpToken.findFirst({
      where: { email, tenantId: tenant.id, purpose: "login", code },
      orderBy: { createdAt: "desc" },
    });
    if (!otp || otp.expiresAt < new Date()) {
      throw new UnauthorizedException("Invalid or expired code");
    }

    const user = await this.prisma.user.findUnique({
      where: { tenantId_email: { tenantId: tenant.id, email } },
      include: {
        role: {
          include: { rolePermissions: { include: { permission: true } } },
        },
      },
    });
    if (!user) throw new UnauthorizedException("Invalid credentials");

    await this.prisma.otpToken.deleteMany({
      where: { email, purpose: "login" },
    });
    return this.generateTokens(user, tenant);
  }

  async setupMfa(userId: string, tenantId: string) {
    const user = await this.prisma.user.findFirst({
      where: { id: userId, tenantId },
    });
    if (!user) throw new BadRequestException("User not found");

    const secret = speakeasy.generateSecret({
      name: `ERPFlow (${user.email})`,
    });
    await this.prisma.user.update({
      where: { id: userId },
      data: { mfaSecret: secret.base32 },
    });
    return { secret: secret.base32, otpauthUrl: secret.otpauth_url };
  }

  async confirmMfa(userId: string, tenantId: string, code: string) {
    const user = await this.prisma.user.findFirst({
      where: { id: userId, tenantId },
    });
    if (!user?.mfaSecret) throw new BadRequestException("MFA not initialized");

    const valid = speakeasy.totp.verify({
      secret: user.mfaSecret,
      encoding: "base32",
      token: code,
      window: 1,
    });
    if (!valid) throw new BadRequestException("Invalid MFA code");

    await this.prisma.user.update({
      where: { id: userId },
      data: { mfaEnabled: true },
    });
    return { success: true };
  }

  private async generateTokens(
    user: {
      id: string;
      email: string;
      firstName: string;
      lastName: string;
      tenantId: string;
      role: {
        slug: string;
        rolePermissions: { permission: { slug: string } }[];
      };
    },
    tenant: { id: string; slug: string; name: string },
  ) {
    const permissions = user.role.rolePermissions.map(
      (rp) => rp.permission.slug,
    );
    if (permissions.includes("*")) permissions.push("*");

    const payload: JwtPayload = {
      sub: user.id,
      email: user.email,
      tenantId: tenant.id,
      role: user.role.slug,
      type: "access",
    };

    const accessToken = this.jwtService.sign(payload, {
      secret: this.config.get("JWT_SECRET"),
      expiresIn: this.config.get("JWT_EXPIRES_IN", "15m"),
    });

    const refreshToken = this.jwtService.sign(
      { ...payload, type: "refresh", jti: randomUUID() },
      {
        secret: this.config.get("JWT_REFRESH_SECRET"),
        expiresIn: this.config.get("JWT_REFRESH_EXPIRES_IN", "7d"),
      },
    );

    await this.prisma.userSession.deleteMany({ where: { userId: user.id } });
    await this.prisma.userSession.create({
      data: {
        tenantId: tenant.id,
        userId: user.id,
        refreshToken,
        expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
      },
    });

    await this.prisma.user.update({
      where: { id: user.id },
      data: { lastLoginAt: new Date() },
    });

    const subscription = await this.subscriptionService.getActiveSubscription(
      tenant.id,
    );

    return {
      accessToken,
      refreshToken,
      expiresIn: 900,
      user: {
        id: user.id,
        email: user.email,
        firstName: user.firstName,
        lastName: user.lastName,
        role: user.role.slug,
        permissions,
      },
      tenant: {
        id: tenant.id,
        slug: tenant.slug,
        name: tenant.name,
        modules: subscription?.modules.map((m) => m.module.code) ?? [],
      },
    };
  }
}
