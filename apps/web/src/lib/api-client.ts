import axios, {
  AxiosHeaders,
  AxiosRequestConfig,
  InternalAxiosRequestConfig,
} from "axios";

const API_URL =
  process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000/api/v1";

let refreshPromise: Promise<string | null> | null = null;

function isTokenExpired(token: string, skewMs = 30_000): boolean {
  try {
    const payload = JSON.parse(atob(token.split(".")[1] ?? ""));
    return payload.exp * 1000 < Date.now() + skewMs;
  } catch {
    return true;
  }
}

function setAuthHeader(config: InternalAxiosRequestConfig, token: string) {
  if (!config.headers) {
    config.headers = new AxiosHeaders();
  }
  if (config.headers instanceof AxiosHeaders) {
    config.headers.set("Authorization", `Bearer ${token}`);
    return;
  }
  (config.headers as Record<string, string>).Authorization = `Bearer ${token}`;
}

function clearSession() {
  if (typeof window === "undefined") return;
  localStorage.removeItem("accessToken");
  localStorage.removeItem("refreshToken");
  localStorage.removeItem("tenantSlug");
  if (!window.location.pathname.startsWith("/login")) {
    window.location.href = "/login";
  }
}

async function refreshAccessToken(): Promise<string | null> {
  if (typeof window === "undefined") return null;

  const refreshToken = localStorage.getItem("refreshToken");
  if (!refreshToken) {
    clearSession();
    return null;
  }

  if (!refreshPromise) {
    refreshPromise = axios
      .post<{ accessToken: string }>(`${API_URL}/auth/refresh`, {
        refreshToken,
      })
      .then((res) => {
        localStorage.setItem("accessToken", res.data.accessToken);
        return res.data.accessToken;
      })
      .catch(() => {
        clearSession();
        return null;
      })
      .finally(() => {
        refreshPromise = null;
      });
  }

  return refreshPromise;
}

async function getValidAccessToken(): Promise<string | null> {
  if (typeof window === "undefined") return null;

  const accessToken = localStorage.getItem("accessToken");
  if (accessToken && !isTokenExpired(accessToken)) {
    return accessToken;
  }

  return refreshAccessToken();
}

const axiosClient = axios.create({
  baseURL: API_URL,
  headers: { "Content-Type": "application/json" },
});

axiosClient.interceptors.request.use(async (config) => {
  if (typeof window === "undefined") return config;

  const url = config.url ?? "";
  if (url.includes("/auth/login") || url.includes("/auth/register")) {
    return config;
  }

  const tenantSlug = localStorage.getItem("tenantSlug");
  if (tenantSlug) {
    config.headers.set?.("X-Tenant-Slug", tenantSlug);
    if (!config.headers.set) {
      (config.headers as Record<string, string>)["X-Tenant-Slug"] = tenantSlug;
    }
  }

  const token = await getValidAccessToken();
  if (!token) {
    return Promise.reject(
      new axios.CanceledError("Session expired. Please sign in again."),
    );
  }
  setAuthHeader(config, token);

  return config;
});

axiosClient.interceptors.response.use(
  (res) => res,
  async (error) => {
    const status = error.response?.status;
    const config = error.config as InternalAxiosRequestConfig & {
      _retry?: boolean;
    };

    if (
      status === 401 &&
      typeof window !== "undefined" &&
      config &&
      !config._retry &&
      !String(config.url ?? "").includes("/auth/")
    ) {
      config._retry = true;
      const token = await refreshAccessToken();
      if (token) {
        setAuthHeader(config, token);
        return axiosClient.request(config);
      }
    }

    return Promise.reject(error);
  },
);

async function request<T>(config: AxiosRequestConfig): Promise<T> {
  const res = await axiosClient.request<T>(config);
  return res.data;
}

export const apiClient = {
  get<T>(url: string, config?: AxiosRequestConfig) {
    return request<T>({ ...config, method: "GET", url });
  },
  post<T>(url: string, data?: unknown, config?: AxiosRequestConfig) {
    return request<T>({ ...config, method: "POST", url, data });
  },
  patch<T>(url: string, data?: unknown, config?: AxiosRequestConfig) {
    return request<T>({ ...config, method: "PATCH", url, data });
  },
  delete<T>(url: string, config?: AxiosRequestConfig) {
    return request<T>({ ...config, method: "DELETE", url });
  },
};

export { getValidAccessToken, clearSession };
