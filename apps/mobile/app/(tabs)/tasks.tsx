import { useEffect, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  RefreshControl,
} from "react-native";
import { router } from "expo-router";
import { api } from "@/lib/api";
import { syncEngine } from "@/sync/sync-engine";

type Notification = {
  id: string;
  title: string;
  body: string;
  isRead: boolean;
};

export default function TasksScreen() {
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [kpis, setKpis] = useState<{ pendingApprovals: number } | null>(null);

  async function load() {
    const [inbox, notifs] = await Promise.all([
      api<{ pendingApprovals: number }>("GET", "/mobile/inbox"),
      api<Notification[]>("GET", "/workflow/notifications"),
    ]);
    setKpis(inbox);
    setNotifications(notifs);
  }

  useEffect(() => {
    load().catch(() => {});
  }, []);

  async function syncNow() {
    await syncEngine.sync();
    await load();
  }

  return (
    <ScrollView
      style={styles.container}
      refreshControl={
        <RefreshControl refreshing={false} onRefresh={() => load()} />
      }
    >
      <Text style={styles.title}>Tasks & Notifications</Text>
      {kpis && (
        <TouchableOpacity
          style={styles.approvalCard}
          onPress={() => router.push("/approvals")}
        >
          <Text style={styles.approvalCount}>{kpis.pendingApprovals}</Text>
          <Text style={styles.approvalLabel}>Pending approvals</Text>
        </TouchableOpacity>
      )}
      <TouchableOpacity style={styles.syncBtn} onPress={syncNow}>
        <Text style={styles.syncText}>
          Sync offline queue ({syncEngine.pendingCount})
        </Text>
      </TouchableOpacity>
      {notifications.map((n) => (
        <View key={n.id} style={styles.card}>
          <Text style={styles.cardTitle}>{n.title}</Text>
          <Text style={styles.cardBody}>{n.body}</Text>
        </View>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 20, backgroundColor: "#f8fafc" },
  title: { fontSize: 22, fontWeight: "bold", marginBottom: 16 },
  approvalCard: {
    backgroundColor: "#2563eb",
    padding: 20,
    borderRadius: 12,
    alignItems: "center",
    marginBottom: 16,
  },
  approvalCount: { fontSize: 32, fontWeight: "bold", color: "#fff" },
  approvalLabel: { color: "#dbeafe" },
  syncBtn: {
    backgroundColor: "#0f172a",
    padding: 12,
    borderRadius: 8,
    marginBottom: 16,
  },
  syncText: { color: "#fff", textAlign: "center" },
  card: {
    backgroundColor: "#fff",
    padding: 14,
    borderRadius: 10,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: "#e2e8f0",
  },
  cardTitle: { fontWeight: "600" },
  cardBody: { color: "#64748b", marginTop: 4, fontSize: 13 },
});
