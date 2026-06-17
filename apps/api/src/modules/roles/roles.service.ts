import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { PrismaService } from "../../prisma/prisma.service";
import { RoleScope } from "@prisma/client";

function slugify(name: string): string {
  return name
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

@Injectable()
export class RolesService {
  constructor(private readonly prisma: PrismaService) {}

  list(tenantId: string) {
    return this.prisma.role.findMany({
      where: { tenantId },
      include: {
        rolePermissions: { include: { permission: true } },
        _count: { select: { users: true } },
      },
      orderBy: [{ isSystem: "desc" }, { name: "asc" }],
    });
  }

  listPermissions() {
    return this.prisma.permission.findMany({
      where: { slug: { not: "*" } },
      orderBy: [{ module: "asc" }, { action: "asc" }, { resource: "asc" }],
    });
  }

  private async uniqueSlug(tenantId: string, base: string): Promise<string> {
    let slug = base;
    let n = 2;
    while (await this.prisma.role.findFirst({ where: { tenantId, slug } })) {
      slug = `${base}-${n++}`;
    }
    return slug;
  }

  async create(
    tenantId: string,
    body: { name: string; scope: RoleScope; permissionIds: string[] },
  ) {
    const name = body.name?.trim();
    if (!name) throw new BadRequestException("Role name is required");

    const baseSlug = slugify(name);
    if (!baseSlug) {
      throw new BadRequestException(
        "Role name must contain letters or numbers",
      );
    }

    const slug = await this.uniqueSlug(tenantId, baseSlug);
    const permissionIds = await this.validatePermissionIds(body.permissionIds);

    return this.prisma.$transaction(async (tx) => {
      const role = await tx.role.create({
        data: {
          tenantId,
          name,
          slug,
          scope: body.scope ?? "DEPARTMENT",
          isSystem: false,
        },
      });

      if (permissionIds.length) {
        await tx.rolePermission.createMany({
          data: permissionIds.map((permissionId) => ({
            roleId: role.id,
            permissionId,
          })),
        });
      }

      return tx.role.findUnique({
        where: { id: role.id },
        include: {
          rolePermissions: { include: { permission: true } },
          _count: { select: { users: true } },
        },
      });
    });
  }

  async update(
    tenantId: string,
    roleId: string,
    body: {
      name?: string;
      scope?: RoleScope;
      permissionIds?: string[];
    },
  ) {
    const role = await this.prisma.role.findFirst({
      where: { id: roleId, tenantId },
    });
    if (!role) throw new NotFoundException("Role not found");
    if (role.isSystem) {
      throw new ForbiddenException("System roles cannot be edited");
    }

    const name = body.name?.trim();
    if (body.name !== undefined && !name) {
      throw new BadRequestException("Role name is required");
    }

    const permissionIds =
      body.permissionIds !== undefined
        ? await this.validatePermissionIds(body.permissionIds)
        : undefined;

    return this.prisma.$transaction(async (tx) => {
      await tx.role.update({
        where: { id: roleId },
        data: {
          ...(name ? { name } : {}),
          ...(body.scope ? { scope: body.scope } : {}),
        },
      });

      if (permissionIds !== undefined) {
        await tx.rolePermission.deleteMany({ where: { roleId } });
        if (permissionIds.length) {
          await tx.rolePermission.createMany({
            data: permissionIds.map((permissionId) => ({
              roleId,
              permissionId,
            })),
          });
        }
      }

      return tx.role.findUnique({
        where: { id: roleId },
        include: {
          rolePermissions: { include: { permission: true } },
          _count: { select: { users: true } },
        },
      });
    });
  }

  async remove(tenantId: string, roleId: string) {
    const role = await this.prisma.role.findFirst({
      where: { id: roleId, tenantId },
      include: { _count: { select: { users: true } } },
    });
    if (!role) throw new NotFoundException("Role not found");
    if (role.isSystem) {
      throw new ForbiddenException("System roles cannot be deleted");
    }
    if (role._count.users > 0) {
      throw new ConflictException(
        "Role is assigned to users — reassign them first",
      );
    }

    await this.prisma.role.delete({ where: { id: roleId } });
    return { ok: true };
  }

  private async validatePermissionIds(ids: string[] | undefined) {
    const permissionIds = [...new Set(ids ?? [])];
    if (!permissionIds.length) return [];

    const found = await this.prisma.permission.findMany({
      where: { id: { in: permissionIds }, slug: { not: "*" } },
      select: { id: true },
    });
    if (found.length !== permissionIds.length) {
      throw new BadRequestException("One or more permissions are invalid");
    }
    return permissionIds;
  }
}
