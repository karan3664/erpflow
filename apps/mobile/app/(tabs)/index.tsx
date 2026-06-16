import { useEffect, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  RefreshControl,
} from "react-native";
import { router } from "expo-router";
import { api } from "@/lib/api";
import { useAuthStore } from "@/stores/auth";

type Dashboard = {
  pendingApprovals: number;
  unreadNotifications: number;
  openTickets: number;
  openLeads: number;
  attendance: { checkedIn: boolean; checkedOut: boolean } | null;
};

export default function HomeScreen() {
  const user = useAuthStore((s) => s.user);
  const [data, setData] = useState<Dashboard | null>(null);

  async function load() {
    const d = await api<Dashboard>("GET", "/mobile/dashboard");
    setData(d);
  }

  useEffect(() => {
    load().catch(() => {});
  }, []);

  return (
    <ScrollView
      style={styles.container}
      refreshControl={
        <RefreshControl refreshing={false} onRefresh={() => load()} />
      }
    >
      <Text style={styles.greeting}>Welcome, {user?.firstName ?? "there"}</Text>
      {data && (
        <View style={styles.grid}>
          <Stat label="Approvals" value={data.pendingApprovals} />
          <Stat label="Notifications" value={data.unreadNotifications} />
          <Stat label="Service tickets" value={data.openTickets} />
          <Stat label="Open leads" value={data.openLeads} />
        </View>
      )}
      <View style={styles.links}>
        <LinkButton title="CRM" onPress={() => router.push("/crm")} />
        <LinkButton title="Sales" onPress={() => router.push("/sales")} />
        <LinkButton title="Service" onPress={() => router.push("/service")} />
        <LinkButton
          title="Manager approvals"
          onPress={() => router.push("/approvals")}
        />
      </View>
    </ScrollView>
  );
}

function Stat({ label, value }: { label: string; value: number }) {
  return (
    <View style={styles.stat}>
      <Text style={styles.statValue}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );
}

function LinkButton({
  title,
  onPress,
}: {
  title: string;
  onPress: () => void;
}) {
  return (
    <TouchableOpacity style={styles.linkBtn} onPress={onPress}>
      <Text style={styles.linkBtnText}>{title}</Text>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#f8fafc" },
  greeting: {
    fontSize: 22,
    fontWeight: "bold",
    color: "#0f172a",
    padding: 20,
  },
  grid: {
    flexDirection: "row",
    flexWrap: "wrap",
    paddingHorizontal: 12,
    gap: 12,
  },
  stat: {
    width: "47%",
    backgroundColor: "#fff",
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#e2e8f0",
  },
  statValue: { fontSize: 24, fontWeight: "bold", color: "#2563eb" },
  statLabel: { fontSize: 12, color: "#64748b", marginTop: 4 },
  links: { padding: 20, gap: 10 },
  linkBtn: {
    backgroundColor: "#0f172a",
    padding: 14,
    borderRadius: 10,
  },
  linkBtnText: { color: "#fff", fontWeight: "600", textAlign: "center" },
});
