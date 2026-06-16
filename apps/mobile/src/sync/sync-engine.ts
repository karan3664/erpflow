import { MMKV } from "react-native-mmkv";
import { getAccessToken } from "@/lib/api";

const storage = new MMKV({ id: "nexera-offline" });
const API_URL =
  process.env.EXPO_PUBLIC_API_URL ?? "http://localhost:4000/api/v1";

export interface OfflineAction {
  id: string;
  type: "CREATE" | "UPDATE" | "DELETE";
  module: string;
  endpoint: string;
  payload: object;
  createdAt: string;
  retryCount: number;
}

function uuid() {
  return `offline-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

export class SyncEngine {
  private queue: OfflineAction[] = [];
  private syncing = false;

  constructor() {
    const stored = storage.getString("offline-queue");
    if (stored) this.queue = JSON.parse(stored) as OfflineAction[];
  }

  enqueue(action: Omit<OfflineAction, "id" | "createdAt" | "retryCount">) {
    const entry: OfflineAction = {
      ...action,
      id: uuid(),
      createdAt: new Date().toISOString(),
      retryCount: 0,
    };
    this.queue.push(entry);
    this.persist();
    void this.sync();
    return entry;
  }

  async sync() {
    if (this.syncing || this.queue.length === 0) return;
    const token = getAccessToken();
    if (!token) return;

    this.syncing = true;
    const batch = [...this.queue];
    try {
      const res = await fetch(`${API_URL}/mobile/sync`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          actions: batch.map((a) => ({
            id: a.id,
            type: a.type,
            endpoint: a.endpoint,
            payload: a.payload,
          })),
        }),
      });
      const data = (await res.json()) as {
        results?: { id: string; success: boolean }[];
      };
      if (res.ok && data.results) {
        const synced = new Set(
          data.results.filter((r) => r.success).map((r) => r.id),
        );
        this.queue = this.queue.filter((a) => !synced.has(a.id));
        this.persist();
      }
    } catch {
      // keep queue for retry
    } finally {
      this.syncing = false;
    }
  }

  private persist() {
    storage.set("offline-queue", JSON.stringify(this.queue));
  }

  get pendingCount() {
    return this.queue.length;
  }
}

export const syncEngine = new SyncEngine();
