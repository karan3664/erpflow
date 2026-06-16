"use client";

import { useEffect, useState } from "react";
import { AppShell } from "@/components/app-shell";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { apiClient } from "@/lib/api-client";

type TenantDomain = { domain: string; status: string };
type BrandingState = {
  brandName?: string;
  domains?: TenantDomain[];
};

export default function BrandingPage() {
  const [branding, setBranding] = useState<BrandingState | null>(null);
  const [brandName, setBrandName] = useState("");
  const [domain, setDomain] = useState("");

  async function load() {
    const b = await apiClient.get<BrandingState>("/branding");
    setBranding(b);
    setBrandName(b.brandName ?? "");
  }

  useEffect(() => {
    load().catch(() => {});
  }, []);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    await apiClient.patch("/branding", {
      brandName,
      primaryColor: "#2563EB",
    });
    await load();
  }

  async function addDomain(e: React.FormEvent) {
    e.preventDefault();
    await apiClient.post("/branding/domains", { domain });
    setDomain("");
    await load();
  }

  return (
    <AppShell>
      <div className="space-y-6 max-w-xl">
        <h1 className="text-2xl font-bold">White Label</h1>
        <Card>
          <CardHeader>
            <CardTitle>Branding</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={save} className="space-y-4">
              <div>
                <Label>Brand name</Label>
                <Input
                  value={brandName}
                  onChange={(e) => setBrandName(e.target.value)}
                />
              </div>
              <Button type="submit">Save</Button>
            </form>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Custom Domain</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={addDomain} className="flex gap-4">
              <Input
                placeholder="app.yourcompany.com"
                value={domain}
                onChange={(e) => setDomain(e.target.value)}
              />
              <Button type="submit">Add</Button>
            </form>
            {branding?.domains?.length ? (
              <ul className="mt-4 text-sm text-muted-foreground">
                {branding.domains.map((d) => (
                  <li key={d.domain}>
                    {d.domain} — {d.status}
                  </li>
                ))}
              </ul>
            ) : null}
          </CardContent>
        </Card>
      </div>
    </AppShell>
  );
}
