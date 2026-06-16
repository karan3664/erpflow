import Link from "next/link";
import { Button } from "@/components/ui/button";

const features = [
  "Multi-tenant ERP + CRM",
  "Sales, Inventory, Purchase, Accounts",
  "HRMS, Service, Manufacturing",
  "Mobile app with offline sync",
  "Analytics, API & white-label",
];

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-950 via-slate-900 to-blue-950 text-white">
      <header className="max-w-6xl mx-auto px-6 py-6 flex justify-between items-center">
        <span className="text-xl font-bold tracking-tight">ERPFlow</span>
        <nav className="flex gap-4 text-sm">
          <Link href="/login" className="text-slate-300 hover:text-white">
            Sign in
          </Link>
          <Link href="/register">
            <Button
              size="sm"
              className="bg-primary text-white hover:bg-primary/90"
            >
              Start free trial
            </Button>
          </Link>
        </nav>
      </header>

      <main className="max-w-6xl mx-auto px-6 py-20 text-center">
        <p className="text-blue-400 text-sm font-medium mb-4">
          v1.0 — Now launching
        </p>
        <h1 className="text-4xl md:text-6xl font-bold tracking-tight max-w-3xl mx-auto">
          Enterprise ERP built for growing Indian businesses
        </h1>
        <p className="mt-6 text-lg text-slate-300 max-w-2xl mx-auto">
          CRM, sales, inventory, accounts, HRMS, and more — one platform,
          multi-branch, mobile-ready. 14-day free trial, no credit card
          required.
        </p>
        <div className="mt-10 flex flex-wrap justify-center gap-4">
          <Link href="/register">
            <Button size="lg" className="text-base px-8">
              Create workspace
            </Button>
          </Link>
          <Link href="/login">
            <Button
              size="lg"
              variant="outline"
              className="text-base px-8 border-slate-400 bg-transparent text-white hover:bg-white/10 hover:text-white hover:border-white"
            >
              Sign in
            </Button>
          </Link>
        </div>

        <ul className="mt-20 grid md:grid-cols-2 lg:grid-cols-3 gap-4 text-left max-w-4xl mx-auto">
          {features.map((f) => (
            <li
              key={f}
              className="rounded-xl border border-slate-700/50 bg-slate-800/30 px-5 py-4 text-slate-200"
            >
              {f}
            </li>
          ))}
        </ul>

        <p className="mt-16 text-sm text-slate-500">
          Trusted by pilot customers in textiles, auto components, and
          distribution.
        </p>
      </main>

      <footer className="max-w-6xl mx-auto px-6 py-10 text-center border-t border-slate-800">
        <a
          href="https://karandigitallabs.com"
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex flex-col items-center gap-3 text-slate-400 hover:text-white transition-colors"
        >
          <img
            src="/branding/kdl-logo-small.webp"
            alt="Karan Digital Labs"
            width={48}
            height={48}
            className="rounded-lg"
          />
          <span className="text-sm">
            © {new Date().getFullYear()} ERPFlow ·{" "}
            <span className="text-slate-300 font-medium">
              Karan Digital Labs
            </span>
          </span>
          <span className="text-xs text-slate-500">karandigitallabs.com</span>
        </a>
      </footer>
    </div>
  );
}
