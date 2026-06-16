"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useAuth } from "@/hooks/use-auth";
import { ThemeToggle } from "@/components/theme-toggle";
import {
  LayoutDashboard,
  CreditCard,
  Users,
  Building2,
  Target,
  Kanban,
  ShoppingCart,
  Package,
  Truck,
  Calculator,
  UserCircle,
  Wrench,
  Factory,
  FolderKanban,
  FileText,
  GitBranch,
  BarChart3,
  LifeBuoy,
  Key,
  Palette,
} from "lucide-react";

const nav = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/crm", label: "CRM", icon: Target },
  { href: "/crm/leads", label: "Leads", icon: Target, indent: true },
  { href: "/crm/pipeline", label: "Pipeline", icon: Kanban, indent: true },
  { href: "/sales", label: "Sales", icon: ShoppingCart },
  {
    href: "/sales/quotations",
    label: "Quotations",
    icon: ShoppingCart,
    indent: true,
  },
  { href: "/inventory", label: "Inventory", icon: Package },
  { href: "/purchase", label: "Purchase", icon: Truck },
  { href: "/accounts", label: "Accounts", icon: Calculator },
  { href: "/hrms", label: "HRMS", icon: UserCircle },
  { href: "/service", label: "Service", icon: Wrench },
  { href: "/manufacturing", label: "Manufacturing", icon: Factory },
  { href: "/projects", label: "Projects", icon: FolderKanban },
  { href: "/documents", label: "Documents", icon: FileText },
  { href: "/workflow", label: "Approvals", icon: GitBranch },
  { href: "/analytics", label: "Analytics", icon: BarChart3 },
  { href: "/helpdesk", label: "Helpdesk", icon: LifeBuoy },
  { href: "/settings/billing", label: "Billing", icon: CreditCard },
  { href: "/settings/branding", label: "Branding", icon: Palette },
  { href: "/settings/api", label: "API", icon: Key },
  { href: "/settings/users", label: "Users", icon: Users },
  { href: "/settings/branches", label: "Branches", icon: Building2 },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { user } = useAuth();

  return (
    <div className="min-h-screen flex bg-background">
      <aside
        className="w-64 shrink-0 flex flex-col text-white"
        style={{ background: "var(--erp-sidebar-bg, #0f172a)" }}
      >
        <div className="p-6 border-b border-white/10">
          <span className="font-bold text-lg tracking-tight">ERPFlow</span>
          <p className="text-xs text-white/60 mt-1">Enterprise SaaS</p>
        </div>
        <nav className="flex-1 p-4 space-y-1 overflow-y-auto">
          {nav.map(({ href, label, icon: Icon, indent }) => {
            const active =
              pathname === href ||
              (href !== "/dashboard" && pathname.startsWith(href + "/"));
            return (
              <Link
                key={href}
                href={href}
                className={`flex items-center gap-3 px-3 py-2 rounded-md text-sm transition-colors ${
                  indent ? "ml-3 text-xs" : ""
                } ${
                  active
                    ? "bg-primary text-white font-medium"
                    : "text-slate-300 hover:bg-primary hover:text-white"
                }`}
              >
                {!indent && <Icon className="h-4 w-4" />}
                {label}
              </Link>
            );
          })}
        </nav>
        <div className="p-4 border-t border-white/10 text-xs text-white/50">
          {user?.email ?? ""}
        </div>
      </aside>
      <div className="flex-1 flex flex-col min-w-0">
        <header className="h-14 border-b flex items-center justify-end px-6 gap-3 bg-background">
          <ThemeToggle />
        </header>
        <main className="flex-1 p-6 overflow-auto">{children}</main>
      </div>
    </div>
  );
}
