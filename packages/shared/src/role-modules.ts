export interface PermissionLike {
  id: string;
  module: string;
  action: string;
  resource: string;
  slug: string;
}

/** Group seed/API permissions by module prefix */
export function groupPermissionsByModule<T extends PermissionLike>(
  permissions: T[],
): Map<string, T[]> {
  const map = new Map<string, T[]>();
  for (const p of permissions) {
    if (p.slug === "*") continue;
    const list = map.get(p.module) ?? [];
    list.push(p);
    map.set(p.module, list);
  }
  return map;
}

export function permissionIdsForModule<T extends PermissionLike>(
  permissions: T[],
  module: string,
): string[] {
  return permissions.filter((p) => p.module === module).map((p) => p.id);
}

export function readPermissionIdsForModule<T extends PermissionLike>(
  permissions: T[],
  module: string,
): string[] {
  return permissions
    .filter((p) => p.module === module && p.action === "read")
    .map((p) => p.id);
}

export function isModuleVisibleInNav<T extends PermissionLike>(
  permissions: T[],
  selectedIds: Set<string>,
  module: string,
): boolean {
  const readIds = readPermissionIdsForModule(permissions, module);
  if (!readIds.length) {
    return permissions
      .filter((p) => p.module === module)
      .some((p) => selectedIds.has(p.id));
  }
  return readIds.every((id) => selectedIds.has(id));
}

export function isModuleFullyEnabled<T extends PermissionLike>(
  permissions: T[],
  selectedIds: Set<string>,
  module: string,
): boolean {
  const ids = permissionIdsForModule(permissions, module);
  return ids.length > 0 && ids.every((id) => selectedIds.has(id));
}
