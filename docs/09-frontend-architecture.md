# Frontend Architecture

# Nexera Platform — Next.js 15 Client Portal

## Stack

- **Framework:** Next.js 15 (App Router)
- **Language:** TypeScript
- **Styling:** Tailwind CSS + ShadCN UI
- **State:** Redux Toolkit (auth, tenant, UI) + React Query (server state)
- **Forms:** React Hook Form + Zod validation
- **Charts:** Recharts
- **Tables:** TanStack Table

## App Router Structure

```
app/
├── (auth)/                    # Public routes (no sidebar)
│   ├── login/
│   ├── register/
│   ├── forgot-password/
│   └── verify-email/
├── (dashboard)/               # Protected routes (sidebar layout)
│   ├── layout.tsx             # Sidebar + header + module nav
│   ├── page.tsx               # Dashboard home
│   ├── crm/
│   │   ├── leads/
│   │   ├── opportunities/
│   │   └── pipeline/
│   ├── sales/
│   ├── inventory/
│   ├── hrms/
│   ├── settings/
│   │   ├── profile/
│   │   ├── users/
│   │   ├── roles/
│   │   ├── branches/
│   │   └── branding/
│   └── billing/
└── middleware.ts              # Auth + tenant + subscription checks
```

## Middleware Logic

```typescript
// middleware.ts
1. Extract tenant from subdomain
2. Check auth token in cookie
3. If unauthenticated → redirect /login
4. If subscription expired → redirect /billing (except billing routes)
5. Attach tenant slug header for API calls
```

## State Management

### Redux Slices

| Slice    | State                         | Purpose              |
| -------- | ----------------------------- | -------------------- |
| `auth`   | user, tokens, isAuthenticated | Login/logout/session |
| `tenant` | tenant, branding, modules     | Tenant context       |
| `ui`     | sidebarOpen, theme, locale    | UI preferences       |

### React Query

- All API data fetched via React Query hooks
- Query keys: `['crm', 'leads', filters]`
- Optimistic updates for CRUD operations
- Stale time: 30s for lists, 5min for settings

## API Client

```typescript
// lib/api-client.ts
const api = axios.create({ baseURL: process.env.NEXT_PUBLIC_API_URL });

api.interceptors.request.use((config) => {
  config.headers.Authorization = `Bearer ${getAccessToken()}`;
  config.headers["X-Tenant-Slug"] = getTenantSlug();
  return config;
});

api.interceptors.response.use(
  (res) => res,
  async (error) => {
    if (error.response?.status === 401) {
      await refreshToken();
      return api.retry(error.config);
    }
    throw error;
  },
);
```

## Module Gating (UI)

Sidebar renders only modules in subscription entitlements:

```typescript
const { modules } = useSubscription();
const navItems = ALL_NAV_ITEMS.filter((item) =>
  modules.includes(item.moduleCode),
);
```

Route-level guard:

```typescript
// app/(dashboard)/crm/layout.tsx
export default function CrmLayout({ children }) {
  const { hasModule } = useSubscription();
  if (!hasModule('CRM')) return <UpgradePrompt module="CRM" />;
  return children;
}
```

## Permission Hooks

```typescript
function usePermission(permission: string): boolean {
  const { user } = useAuth();
  return user?.permissions?.includes(permission) ?? false;
}

function useCanAccess(module: ModuleCode): boolean {
  const { modules } = useSubscription();
  return modules.includes(module);
}
```

## White Label / Theming

```typescript
// Tenant branding injected via CSS variables
:root {
  --primary: ${tenant.primaryColor};
  --secondary: ${tenant.secondaryColor};
}
```

Dynamic logo in sidebar/header from `tenant.branding.logoUrl`.

## Dark Mode

- Tailwind `dark:` classes throughout
- Theme stored in Redux `ui.theme` + localStorage
- System preference detection on first visit

## Super Admin Panel (apps/admin)

Separate Next.js app with:

- Platform dashboard (MRR, ARR, tenant count)
- Tenant management (create, suspend, impersonate)
- Plan & module catalog management
- Revenue analytics
- Support ticket management
- System health monitoring

Same tech stack, different route structure under `(dashboard)/`.

## Performance

- Server Components for static layout shells
- Client Components for interactive module pages
- Dynamic imports for heavy modules (charts, PDF viewer)
- Image optimization via `next/image`
- Route prefetching on sidebar hover
