import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { UserStatus } from "@prisma/client";
import { randomBytes } from "crypto";
import * as bcrypt from "bcrypt";
import { PrismaService } from "../../prisma/prisma.service";
import { SubscriptionService } from "../subscription/subscription.service";

@Injectable()
export class UsersService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly subscriptionService: SubscriptionService,
  ) {}

  async invite(
    tenantId: string,
    body: {
      email: string;
      firstName: string;
      lastName: string;
      roleId: string;
      password?: string;
    },
  ) {
    const email = body.email.trim().toLowerCase();
    if (!email) throw new BadRequestException("Email is required");

    const existing = await this.prisma.user.findFirst({
      where: { tenantId, email },
    });
    if (existing) throw new ConflictException("Email already registered");

    const role = await this.prisma.role.findFirst({
      where: { id: body.roleId, tenantId },
    });
    if (!role) throw new BadRequestException("Invalid role");

    await this.subscriptionService.checkUserLimit(tenantId);

    const plainPassword =
      body.password?.trim() || `Welcome@${randomBytes(4).toString("hex")}`;
    const passwordHash = await bcrypt.hash(plainPassword, 12);

    const user = await this.prisma.user.create({
      data: {
        tenantId,
        email,
        firstName: body.firstName.trim(),
        lastName: body.lastName.trim(),
        roleId: body.roleId,
        passwordHash,
        status: "ACTIVE",
        emailVerified: true,
      },
      include: { role: true },
    });

    return {
      user,
      temporaryPassword: body.password ? undefined : plainPassword,
    };
  }

  async update(
    tenantId: string,
    userId: string,
    body: { roleId?: string; status?: UserStatus },
  ) {
    const user = await this.prisma.user.findFirst({
      where: { id: userId, tenantId },
    });
    if (!user) throw new NotFoundException("User not found");

    if (body.roleId) {
      const role = await this.prisma.role.findFirst({
        where: { id: body.roleId, tenantId },
      });
      if (!role) throw new BadRequestException("Invalid role");
    }

    return this.prisma.user.update({
      where: { id: userId },
      data: {
        ...(body.roleId ? { roleId: body.roleId } : {}),
        ...(body.status ? { status: body.status } : {}),
      },
      include: { role: true, branch: true, department: true },
    });
  }
}
