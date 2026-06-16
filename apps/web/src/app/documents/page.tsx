"use client";

import { useEffect, useState } from "react";
import { AppShell } from "@/components/app-shell";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { apiClient } from "@/lib/api-client";

export default function DocumentsPage() {
  const [docs, setDocs] = useState<unknown[]>([]);
  const [alerts, setAlerts] = useState<unknown[]>([]);
  const [title, setTitle] = useState("");

  async function load() {
    const [d, a] = await Promise.all([
      apiClient.get("/documents"),
      apiClient.get("/documents/expiry-alerts"),
    ]);
    setDocs(d as unknown[]);
    setAlerts(a as unknown[]);
  }

  useEffect(() => {
    load().catch(() => {});
  }, []);

  async function upload(e: React.FormEvent) {
    e.preventDefault();
    await apiClient.post("/documents/upload", { title });
    setTitle("");
    await load();
  }

  return (
    <AppShell>
      <div className="space-y-6">
        <h1 className="text-2xl font-bold">Document Library</h1>
        <Card>
          <CardHeader>
            <CardTitle>Upload Document</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={upload} className="flex gap-4 max-w-lg">
              <div className="flex-1">
                <Label>Title</Label>
                <Input
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  required
                />
              </div>
              <Button type="submit" className="self-end">
                Upload
              </Button>
            </form>
          </CardContent>
        </Card>
        <div className="grid md:grid-cols-2 gap-6">
          <Card>
            <CardHeader>
              <CardTitle>Documents ({docs.length})</CardTitle>
            </CardHeader>
            <CardContent className="text-sm">
              {docs.length === 0 ? (
                <p className="text-muted-foreground">No documents yet.</p>
              ) : (
                <ul className="space-y-1">
                  {(
                    docs as {
                      id: string;
                      title: string;
                      currentVersion: number;
                    }[]
                  ).map((d) => (
                    <li key={d.id}>
                      {d.title} (v{d.currentVersion})
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle>Expiry Alerts ({alerts.length})</CardTitle>
            </CardHeader>
            <CardContent className="text-sm text-muted-foreground">
              Documents expiring within 30 days.
            </CardContent>
          </Card>
        </div>
      </div>
    </AppShell>
  );
}
