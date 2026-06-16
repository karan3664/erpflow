import { create } from "zustand";
import * as SecureStore from "expo-secure-store";
import { login, setAccessToken, type LoginResponse } from "@/lib/api";

const TOKEN_KEY = "erpflow_access_token";
const REFRESH_KEY = "erpflow_refresh_token";
const TENANT_KEY = "erpflow_tenant_slug";
const USER_KEY = "erpflow_user";

type AuthUser = LoginResponse["user"];

interface AuthState {
  user: AuthUser | null;
  tenantSlug: string | null;
  isLoading: boolean;
  isHydrated: boolean;
  hydrate: () => Promise<void>;
  signIn: (
    tenantSlug: string,
    email: string,
    password: string,
  ) => Promise<void>;
  signOut: () => Promise<void>;
}

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  tenantSlug: null,
  isLoading: false,
  isHydrated: false,

  hydrate: async () => {
    const [token, slug, userJson] = await Promise.all([
      SecureStore.getItemAsync(TOKEN_KEY),
      SecureStore.getItemAsync(TENANT_KEY),
      SecureStore.getItemAsync(USER_KEY),
    ]);
    if (token) {
      setAccessToken(token);
      set({
        user: userJson ? (JSON.parse(userJson) as AuthUser) : null,
        tenantSlug: slug,
        isHydrated: true,
      });
    } else {
      set({ isHydrated: true });
    }
  },

  signIn: async (tenantSlug, email, password) => {
    set({ isLoading: true });
    try {
      const res = await login(tenantSlug, email, password);
      setAccessToken(res.accessToken);
      await Promise.all([
        SecureStore.setItemAsync(TOKEN_KEY, res.accessToken),
        SecureStore.setItemAsync(REFRESH_KEY, res.refreshToken),
        SecureStore.setItemAsync(TENANT_KEY, tenantSlug),
        SecureStore.setItemAsync(USER_KEY, JSON.stringify(res.user)),
      ]);
      set({ user: res.user, tenantSlug, isLoading: false });
    } catch (e) {
      set({ isLoading: false });
      throw e;
    }
  },

  signOut: async () => {
    setAccessToken(null);
    await Promise.all([
      SecureStore.deleteItemAsync(TOKEN_KEY),
      SecureStore.deleteItemAsync(REFRESH_KEY),
      SecureStore.deleteItemAsync(TENANT_KEY),
      SecureStore.deleteItemAsync(USER_KEY),
    ]);
    set({ user: null, tenantSlug: null });
  },
}));
