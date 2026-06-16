export type TokenType = "access" | "refresh" | "mfa" | "platform";

export interface JwtPayload {
  sub: string;
  email: string;
  tenantId?: string;
  role: string;
  type: TokenType;
  jti?: string;
}

export interface AuthUser {
  id: string;
  email: string;
  role: string;
  permissions: string[];
  tenantId?: string;
}

export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
  expiresIn: number;
}

export const TOKEN_KEYS = {
  access: "accessToken",
  refresh: "refreshToken",
  tenantSlug: "tenantSlug",
} as const;

export function hasPermission(
  permissions: string[],
  required: string,
): boolean {
  if (permissions.includes("*")) return true;
  return permissions.includes(required);
}

export function hasAnyPermission(
  permissions: string[],
  required: string[],
): boolean {
  if (permissions.includes("*")) return true;
  return required.some((p) => permissions.includes(p));
}

export function isPlatformRole(role: string): boolean {
  return ["SUPER_ADMIN", "SUPPORT_AGENT", "BILLING_ADMIN"].includes(role);
}

export function parseBearerToken(header?: string): string | null {
  if (!header?.startsWith("Bearer ")) return null;
  return header.slice(7);
}
