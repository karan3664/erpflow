# UI Design System — ERPFlow SaaS

## Design Philosophy

Premium enterprise SaaS — clean, modern, fast, professional. References: **Linear**, **Stripe**, **Vercel**, **Notion**.

---

## Color Tokens

```css
:root {
  --primary: #2563eb;
  --secondary: #0f172a;
  --success: #22c55e;
  --warning: #f59e0b;
  --danger: #ef4444;
  --background: #ffffff;
  --sidebar: #111827;
  --card: #ffffff;
}

.dark {
  --background: #0f172a;
  --sidebar: #111827;
  --card: #1e293b;
}
```

---

## Typography

| Use                   | Font           | Weight             |
| --------------------- | -------------- | ------------------ |
| UI                    | Inter          | 400, 500, 600, 700 |
| Monospace (code, IDs) | JetBrains Mono | 400                |

---

## Components (packages/ui)

- Button (primary, secondary, ghost, destructive)
- Input, Select, Textarea
- Card, Badge, Avatar
- Table (TanStack Table wrapper)
- Dialog, Sheet, Dropdown
- Sidebar layout shell
- KPI stat cards
- Empty states, skeleton loaders
- Theme toggle (light / dark / system)

---

## Layout Patterns

### Client Portal (web)

- Collapsible sidebar (`#111827`)
- Top bar: search, notifications, user menu
- Content: max-width 1440px, 24px padding
- Module routes gated by subscription badge

### Super Admin (admin)

- Dark-first dashboard (`#0F172A` background)
- Dense KPI grid (4 columns desktop)
- Server health widgets (CPU, memory, DB)

---

## Dark Mode

- `next-themes` or Redux `ui.theme` + `localStorage`
- Persist per user
- All ShadCN components use CSS variables
- Charts adapt colors in dark mode

---

## White Label

Per tenant CSS injection:

```css
:root {
  --primary: ${tenant.primaryColor};
}
```

Custom logo on login + sidebar. Custom domain via Cloudflare + Nginx.

---

## Sprint Integration

| Sprint | UI Work                       |
| ------ | ----------------------------- |
| 1      | ShadCN base + tokens          |
| 2      | Theme switcher + dark mode    |
| 5      | Admin dashboard KPI cards     |
| 6+     | Module-specific UI per sprint |
