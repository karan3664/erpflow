"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { apiClient } from "@/lib/api-client";

export default function AdminLoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("admin@erpflow.io");
  const [password, setPassword] = useState("SuperAdmin@123");
  const [error, setError] = useState("");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    try {
      const data = (await apiClient.post("/auth/platform/login", {
        email,
        password,
      })) as { accessToken: string };
      localStorage.setItem("platformToken", data.accessToken);
      router.push("/dashboard");
    } catch {
      setError("Invalid credentials");
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-950 p-4">
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-md space-y-4 bg-gray-900 p-8 rounded-xl border border-gray-800"
      >
        <h1 className="text-2xl font-bold text-white text-center">
          ERPFlow Super Admin
        </h1>
        <input
          className="w-full p-3 rounded-lg bg-gray-800 text-white border border-gray-700"
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="Email"
        />
        <input
          className="w-full p-3 rounded-lg bg-gray-800 text-white border border-gray-700"
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="Password"
        />
        {error && <p className="text-red-400 text-sm">{error}</p>}
        <button
          type="submit"
          className="w-full py-3 bg-blue-600 text-white rounded-lg font-medium hover:bg-blue-700"
        >
          Sign In
        </button>
      </form>
    </div>
  );
}
