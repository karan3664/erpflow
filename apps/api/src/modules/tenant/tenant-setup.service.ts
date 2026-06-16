import { Injectable } from "@nestjs/common";
import { PrismaService } from "../../prisma/prisma.service";

@Injectable()
export class TenantSetupService {
  constructor(private readonly prisma: PrismaService) {}

  async setupTenant(tenantId: string, adminUserId?: string) {
    const allPerms = await this.prisma.permission.findMany();

    const roles = [
      {
        slug: "client-admin",
        name: "Client Admin",
        scope: "TENANT" as const,
        perms: ["*"],
      },
      {
        slug: "branch-manager",
        name: "Branch Manager",
        scope: "BRANCH" as const,
        perms: ["crm:read:leads", "crm:write:leads", "admin:read:users"],
      },
      {
        slug: "department-manager",
        name: "Department Manager",
        scope: "DEPARTMENT" as const,
        perms: ["crm:read:leads", "admin:read:users"],
      },
      {
        slug: "employee",
        name: "Employee",
        scope: "DEPARTMENT" as const,
        perms: ["crm:read:leads"],
      },
      {
        slug: "field-staff",
        name: "Field Staff",
        scope: "BRANCH" as const,
        perms: ["crm:read:leads"],
      },
    ];

    let adminRoleId = "";

    for (const r of roles) {
      const role = await this.prisma.role.create({
        data: {
          tenantId,
          name: r.name,
          slug: r.slug,
          scope: r.scope,
          isSystem: true,
        },
      });
      if (r.slug === "client-admin") adminRoleId = role.id;

      const permIds = allPerms
        .filter((p) => r.perms.includes(p.slug))
        .map((p) => p.id);
      if (permIds.length) {
        await this.prisma.rolePermission.createMany({
          data: permIds.map((permissionId) => ({
            roleId: role.id,
            permissionId,
          })),
          skipDuplicates: true,
        });
      }
    }

    await this.prisma.branch.create({
      data: {
        tenantId,
        name: "Head Office",
        code: "HO",
        isHeadOffice: true,
      },
    });

    return adminRoleId;
  }
}
