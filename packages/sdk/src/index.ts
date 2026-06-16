export type SdkOptions = {
  baseUrl: string;
  apiKey?: string;
  accessToken?: string;
  tenantSlug?: string;
};

export class ErpFlowClient {
  private readonly baseUrl: string;
  private apiKey?: string;
  private accessToken?: string;
  private tenantSlug?: string;

  constructor(options: SdkOptions) {
    this.baseUrl = options.baseUrl.replace(/\/$/, "");
    this.apiKey = options.apiKey;
    this.accessToken = options.accessToken;
    this.tenantSlug = options.tenantSlug;
  }

  setAccessToken(token: string) {
    this.accessToken = token;
  }

  setApiKey(key: string) {
    this.apiKey = key;
  }

  async request<T>(method: string, path: string, body?: unknown): Promise<T> {
    const headers: Record<string, string> = {
      "Content-Type": "application/json",
    };
    if (this.accessToken) {
      headers.Authorization = `Bearer ${this.accessToken}`;
    }
    if (this.apiKey) {
      headers["X-API-Key"] = this.apiKey;
    }

    const res = await fetch(`${this.baseUrl}${path}`, {
      method,
      headers,
      body: body ? JSON.stringify(body) : undefined,
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(`ERPFlow API ${res.status}: ${JSON.stringify(data)}`);
    }
    return data as T;
  }

  login(email: string, password: string, tenantSlug?: string) {
    return this.request<{
      accessToken: string;
      refreshToken: string;
    }>("POST", "/auth/login", {
      email,
      password,
      tenantSlug: tenantSlug ?? this.tenantSlug,
    });
  }

  getKpis() {
    return this.request<Record<string, number>>("GET", "/analytics/kpis");
  }

  listLeads() {
    return this.request<unknown[]>("GET", "/crm/leads");
  }

  validateApiKey() {
    return this.request<{ valid: boolean; tenantId: string }>(
      "POST",
      "/api-mgmt/validate-key",
    );
  }
}

export function createClient(options: SdkOptions) {
  return new ErpFlowClient(options);
}
