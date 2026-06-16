const API_URL =
  process.env.EXPO_PUBLIC_API_URL ?? "http://localhost:4000/api/v1";

export type ApiError = { message: string; status: number };

let accessToken: string | null = null;

export function setAccessToken(token: string | null) {
  accessToken = token;
}

export function getAccessToken() {
  return accessToken;
}

export async function api<T>(
  method: string,
  path: string,
  body?: unknown,
): Promise<T> {
  const res = await fetch(`${API_URL}${path}`, {
    method,
    headers: {
      "Content-Type": "application/json",
      ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw {
      message:
        (data as { message?: string }).message ??
        JSON.stringify(data) ??
        res.statusText,
      status: res.status,
    } satisfies ApiError;
  }
  return data as T;
}

export type LoginResponse = {
  accessToken: string;
  refreshToken: string;
  user: { id: string; email: string; firstName: string; lastName: string };
  tenant: { slug: string; name: string; modules?: string[] };
};

export async function login(
  tenantSlug: string,
  email: string,
  password: string,
) {
  return api<LoginResponse>("POST", "/auth/login", {
    tenantSlug,
    email,
    password,
  });
}
