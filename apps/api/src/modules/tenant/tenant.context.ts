import { AsyncLocalStorage } from "async_hooks";

export interface TenantContext {
  tenantId: string;
  slug: string;
  schemaName: string;
  status: string;
}

export const tenantStorage = new AsyncLocalStorage<TenantContext>();

export const TenantContextStore = {
  get(): TenantContext | undefined {
    return tenantStorage.getStore();
  },
  run<T>(ctx: TenantContext, fn: () => T): T {
    return tenantStorage.run(ctx, fn);
  },
};
