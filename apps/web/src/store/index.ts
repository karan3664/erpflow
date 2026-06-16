import { configureStore } from "@reduxjs/toolkit";
import authReducer from "./auth.slice";
import tenantReducer from "./tenant.slice";
import uiReducer from "./ui.slice";

export const store = configureStore({
  reducer: {
    auth: authReducer,
    tenant: tenantReducer,
    ui: uiReducer,
  },
});

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;
