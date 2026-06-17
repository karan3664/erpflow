"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { AppShell } from "@/components/app-shell";
import { StatusBadge } from "@/components/status-badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { apiClient } from "@/lib/api-client";

type DnsRecord = { type: string; name: string; value: string };

type TenantDomain = {
  id: string;
  domain: string;
  status: string;
  dnsRecords?: DnsRecord[];
};

type BrandingState = {
  brandName?: string;
  logoUrl?: string | null;
  primaryColor?: string;
  secondaryColor?: string;
  faviconUrl?: string | null;
  domains?: TenantDomain[];
};

export default function BrandingPage() {
  const [branding, setBranding] = useState<BrandingState | null>(null);
  const [brandName, setBrandName] = useState("");
  const [logoUrl, setLogoUrl] = useState("");
  const [primaryColor, setPrimaryColor] = useState("#2563EB");
  const [secondaryColor, setSecondaryColor] = useState("#0F172A");
  const [domain, setDomain] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState<string | null>(null);

  async function load() {
    const b = await apiClient.get<BrandingState>("/branding");
    setBranding(b);
    setBrandName(b.brandName ?? "");
    setLogoUrl(b.logoUrl ?? "");
    setPrimaryColor(b.primaryColor ?? "#2563EB");
    setSecondaryColor(b.secondaryColor ?? "#0F172A");
  }

  useEffect(() => {
    load().catch(() => setError("Failed to load branding"));
  }, []);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setMessage("");
    try {
      await apiClient.patch("/branding", {
        brandName,
        logoUrl: logoUrl || null,
        primaryColor,
        secondaryColor,
      });
      setMessage("Branding saved.");
      await load();
    } catch {
      setError("Could not save branding");
    }
  }

  async function addDomain(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setMessage("");
    const value = domain.trim().toLowerCase();
    if (!value) return;
    try {
      await apiClient.post("/branding/domains", { domain: value });
      setDomain("");
      setMessage(`Domain ${value} added. Add DNS records below, then verify.`);
      await load();
    } catch {
      setError("Could not add domain — it may already exist");
    }
  }

  async function verifyDomain(id: string) {
    setLoading(id);
    setError("");
    try {
      await apiClient.patch(`/branding/domains/${id}/verify`);
      setMessage("Domain verified and marked ACTIVE.");
      await load();
    } catch {
      setError("Verification failed");
    } finally {
      setLoading(null);
    }
  }

  async function removeDomain(id: string, name: string) {
    if (!confirm(`Remove domain ${name}?`)) return;
    setLoading(id);
    try {
      await apiClient.delete(`/branding/domains/${id}`);
      setMessage(`Removed ${name}`);
      await load();
    } catch {
      setError("Could not remove domain");
    } finally {
      setLoading(null);
    }
  }

  function copyText(text: string) {
    navigator.clipboard
      .writeText(text)
      .then(() => setMessage("Copied to clipboard"));
  }

  return (
    <AppShell>
      <div className="space-y-6 max-w-3xl">
        <div>
          <h1 className="text-2xl font-bold">White Label</h1>
          <p className="text-sm text-muted-foreground mt-1">
            Brand name, colors, logo, and custom domain for your workspace.
          </p>
        </div>

        {message && (
          <p className="text-sm text-green-700 bg-green-50 border border-green-200 rounded-md px-4 py-3">
            {message}
          </p>
        )}
        {error && (
          <p className="text-sm text-destructive bg-destructive/10 border border-destructive/20 rounded-md px-4 py-3">
            {error}
          </p>
        )}

        <Card>
          <CardHeader>
            <CardTitle>Branding</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={save} className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2 md:col-span-2">
                  <Label>Brand name</Label>
                  <Input
                    value={brandName}
                    onChange={(e) => setBrandName(e.target.value)}
                    placeholder="Your company name"
                  />
                </div>
                <div className="space-y-2 md:col-span-2">
                  <Label>Logo URL</Label>
                  <Input
                    value={logoUrl}
                    onChange={(e) => setLogoUrl(e.target.value)}
                    placeholder="https://cdn.example.com/logo.png"
                  />
                </div>
                <div className="space-y-2">
                  <Label>Primary color</Label>
                  <div className="flex gap-2">
                    <Input
                      type="color"
                      value={primaryColor}
                      onChange={(e) => setPrimaryColor(e.target.value)}
                      className="w-14 h-10 p-1"
                    />
                    <Input
                      value={primaryColor}
                      onChange={(e) => setPrimaryColor(e.target.value)}
                    />
                  </div>
                </div>
                <div className="space-y-2">
                  <Label>Secondary color</Label>
                  <div className="flex gap-2">
                    <Input
                      type="color"
                      value={secondaryColor}
                      onChange={(e) => setSecondaryColor(e.target.value)}
                      className="w-14 h-10 p-1"
                    />
                    <Input
                      value={secondaryColor}
                      onChange={(e) => setSecondaryColor(e.target.value)}
                    />
                  </div>
                </div>
              </div>
              <Button type="submit">Save branding</Button>
            </form>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Custom Domain</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <p className="text-sm text-muted-foreground">
              Use a subdomain like <code>app.yourcompany.com</code>. After
              adding, configure DNS at your registrar, then click Verify.
            </p>
            <form
              onSubmit={addDomain}
              className="flex flex-col sm:flex-row gap-3"
            >
              <Input
                placeholder="app.karandigitallabs.com"
                value={domain}
                onChange={(e) => setDomain(e.target.value)}
                className="flex-1"
              />
              <Button type="submit">Add domain</Button>
            </form>

            {branding?.domains?.length ? (
              <div className="space-y-4 mt-4">
                {branding.domains.map((d) => (
                  <div
                    key={d.id}
                    className="rounded-lg border p-4 space-y-3 bg-muted/20"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="font-medium">{d.domain}</span>
                        <StatusBadge status={d.status} />
                      </div>
                      <div className="flex gap-2">
                        {d.status === "PENDING" && (
                          <Button
                            size="sm"
                            onClick={() => verifyDomain(d.id)}
                            disabled={loading === d.id}
                          >
                            {loading === d.id ? "Verifying..." : "Verify DNS"}
                          </Button>
                        )}
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => removeDomain(d.id, d.domain)}
                          disabled={loading === d.id}
                        >
                          Remove
                        </Button>
                      </div>
                    </div>

                    {d.status === "PENDING" && (
                      <>
                        <p className="text-xs text-muted-foreground">
                          Add these DNS records at your domain provider
                          (GoDaddy, Cloudflare, etc.), wait 5–30 minutes, then
                          Verify.
                        </p>
                        <div className="overflow-x-auto">
                          <table className="w-full text-xs border">
                            <thead>
                              <tr className="bg-muted/50 text-left">
                                <th className="p-2">Type</th>
                                <th className="p-2">Name / Host</th>
                                <th className="p-2">Value</th>
                                <th className="p-2 w-16" />
                              </tr>
                            </thead>
                            <tbody>
                              {(d.dnsRecords ?? []).map((rec, i) => (
                                <tr key={i} className="border-t">
                                  <td className="p-2 font-mono">{rec.type}</td>
                                  <td className="p-2 font-mono break-all">
                                    {rec.name}
                                  </td>
                                  <td className="p-2 font-mono break-all">
                                    {rec.value}
                                  </td>
                                  <td className="p-2">
                                    <Button
                                      type="button"
                                      size="sm"
                                      variant="ghost"
                                      className="h-7 text-xs"
                                      onClick={() => copyText(rec.value)}
                                    >
                                      Copy
                                    </Button>
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      </>
                    )}

                    {d.status === "ACTIVE" && (
                      <p className="text-xs text-green-700">
                        Domain is active. Point your reverse proxy / Coolify to
                        this tenant once production DNS is live.
                      </p>
                    )}
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-sm text-muted-foreground">
                No custom domains yet.
              </p>
            )}
          </CardContent>
        </Card>

        <p className="text-xs text-muted-foreground">
          Need help? See{" "}
          <Link href="/settings/billing" className="text-primary underline">
            Billing
          </Link>{" "}
          for plan limits on white-label features.
        </p>
      </div>
    </AppShell>
  );
}
