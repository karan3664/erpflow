import { createSlice, PayloadAction } from "@reduxjs/toolkit";

interface TenantState {
  tenant: { id: string; slug: string; name: string } | null;
  modules: string[];
  branding: {
    logoUrl?: string;
    primaryColor: string;
    brandName?: string;
  } | null;
}

const initialState: TenantState = { tenant: null, modules: [], branding: null };

const tenantSlice = createSlice({
  name: "tenant",
  initialState,
  reducers: {
    setTenant(state, action: PayloadAction<TenantState["tenant"]>) {
      state.tenant = action.payload;
    },
    setModules(state, action: PayloadAction<string[]>) {
      state.modules = action.payload;
    },
    setBranding(state, action: PayloadAction<TenantState["branding"]>) {
      state.branding = action.payload;
    },
  },
});

export const { setTenant, setModules, setBranding } = tenantSlice.actions;
export default tenantSlice.reducer;
