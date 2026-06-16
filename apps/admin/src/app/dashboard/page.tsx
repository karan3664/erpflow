"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import axios from "axios";

const API = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000/api/v1";

interface SystemHealth {
  status: string;
  hostname: string;
  cpu: { cores: number; load1m: number };
  memory: {
    heapUsedMb: number;
    rssMb: number;
    systemFreeMb: number;
    systemTotalMb: number;
  };
  disk: { freeGb: number; totalGb: number } | null;
  uptimeSeconds: number;
  dependencies: Record<string, { status: string }>;
}

interface DashboardData {
  totalTenants: number;
  activeTenants: number;
  expiredTenants: number;
  mrr: number;
  arr: number;
  totalUsers: number;
  totalBranches: number;
  systemHealth: SystemHealth;
  storage?: { driver: string; configured: boolean };
}

export default function AdminDashboard() {
  const router = useRouter();
  const [data, setData] = useState<DashboardData | null>(null);
  const [tenants, setTenants] = useState<unknown[]>([]);

  useEffect(() => {
    const token = localStorage.getItem("platformToken");
    if (!token) {
      router.push("/login");
      return;
    }
    const headers = { Authorization: `Bearer ${token}` };
    const load = () => {
      axios
        .get(`${API}/platform/dashboard`, { headers })
        .then((r) => setData(r.data));
      axios
        .get(`${API}/platform/tenants`, { headers })
        .then((r) => setTenants(r.data));
    };
    load();
    const interval = setInterval(load, 15000);
    return () => clearInterval(interval);
  }, [router]);

  const metrics = data
    ? [
        { label: "Total Clients", value: data.totalTenants },
        { label: "Active Clients", value: data.activeTenants },
        { label: "Expired Clients", value: data.expiredTenants },
        { label: "MRR", value: `₹${Math.round(data.mrr).toLocaleString()}` },
        { label: "ARR", value: `₹${Math.round(data.arr).toLocaleString()}` },
        { label: "Total Users", value: data.totalUsers },
        { label: "Total Branches", value: data.totalBranches },
        { label: "System Health", value: data.systemHealth?.status ?? "—" },
      ]
    : [];

  return (
    <div className="min-h-screen bg-gray-950 text-white p-8">
      <header className="mb-8 flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold">ERPFlow Super Admin</h1>
          <p className="text-gray-400">Platform overview</p>
        </div>
        <Link href="/login" className="text-sm text-gray-400 hover:text-white">
          Logout
        </Link>
      </header>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        {metrics.map((m) => (
          <div
            key={m.label}
            className="bg-gray-900 rounded-xl p-6 border border-gray-800"
          >
            <p className="text-gray-400 text-sm">{m.label}</p>
            <p className="text-3xl font-bold mt-2">{m.value}</p>
          </div>
        ))}
        {!metrics.length && (
          <p className="text-gray-500">Loading dashboard...</p>
        )}
      </div>
      {data?.systemHealth && (
        <div className="bg-gray-900 rounded-xl p-6 border border-gray-800 mb-8">
          <div className="flex justify-between items-center mb-4">
            <h2 className="font-semibold">Server Health (live)</h2>
            <span
              className={`px-2 py-0.5 rounded text-xs ${
                data.systemHealth.status === "healthy"
                  ? "bg-green-900/50 text-green-400"
                  : "bg-yellow-900/50 text-yellow-400"
              }`}
            >
              {data.systemHealth.status}
            </span>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
            <div>
              <p className="text-gray-500">Host</p>
              <p>{data.systemHealth.hostname}</p>
            </div>
            <div>
              <p className="text-gray-500">CPU Load (1m)</p>
              <p>{data.systemHealth.cpu?.load1m?.toFixed(2) ?? "—"}</p>
            </div>
            <div>
              <p className="text-gray-500">Memory (heap)</p>
              <p>{data.systemHealth.memory?.heapUsedMb ?? 0} MB</p>
            </div>
            <div>
              <p className="text-gray-500">Uptime</p>
              <p>
                {Math.round((data.systemHealth.uptimeSeconds ?? 0) / 60)} min
              </p>
            </div>
            {data.systemHealth.disk && (
              <div>
                <p className="text-gray-500">Disk free</p>
                <p>
                  {data.systemHealth.disk.freeGb} /{" "}
                  {data.systemHealth.disk.totalGb} GB
                </p>
              </div>
            )}
            {data.storage && (
              <div>
                <p className="text-gray-500">Storage</p>
                <p>
                  {data.storage.driver} {data.storage.configured ? "✓" : "✗"}
                </p>
              </div>
            )}
            {data.systemHealth.dependencies &&
              Object.entries(data.systemHealth.dependencies).map(([k, v]) => (
                <div key={k}>
                  <p className="text-gray-500">{k}</p>
                  <p className={v.status === "up" ? "text-green-400" : ""}>
                    {v.status}
                  </p>
                </div>
              ))}
          </div>
        </div>
      )}
      <div className="bg-gray-900 rounded-xl border border-gray-800 overflow-hidden">
        <div className="p-4 border-b border-gray-800 font-semibold">
          Tenants ({tenants.length})
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="text-gray-400 border-b border-gray-800">
              <tr>
                <th className="text-left p-3">Name</th>
                <th className="text-left p-3">Slug</th>
                <th className="text-left p-3">Status</th>
                <th className="text-left p-3">Users</th>
              </tr>
            </thead>
            <tbody>
              {(
                tenants as {
                  id: string;
                  name: string;
                  slug: string;
                  status: string;
                  _count: { users: number };
                }[]
              ).map((t) => (
                <tr key={t.id} className="border-b border-gray-800/50">
                  <td className="p-3">{t.name}</td>
                  <td className="p-3">{t.slug}</td>
                  <td className="p-3">
                    <span className="px-2 py-0.5 rounded bg-green-900/50 text-green-400 text-xs">
                      {t.status}
                    </span>
                  </td>
                  <td className="p-3">{t._count?.users ?? 0}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
