import { useEffect, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
} from "react-native";
import { api } from "@/lib/api";

type Kpis = {
  pendingApprovals: number;
  unreadNotifications: number;
  salesOrdersToday: number;
  openServiceTickets: number;
  activeProjects: number;
};

export default function ApprovalsScreen() {
  const [kpis, setKpis] = useState<Kpis | null>(null);
  const [inbox, setInbox] = useState<
    { id: string; instance?: { entityType: string } }[]
  >([]);

  useEffect(() => {
    Promise.all([
      api<Kpis>("GET", "/mobile/manager/kpis"),
      api("GET", "/workflow/inbox"),
    ])
      .then(([k, i]) => {
        setKpis(k);
        setInbox(i as typeof inbox);
      })
      .catch(() => {});
  }, []);

  return (
    <ScrollView style={styles.container}>
      {kpis && (
        <View style={styles.kpiGrid}>
          <Kpi label="Approvals" value={kpis.pendingApprovals} />
          <Kpi label="Notifications" value={kpis.unreadNotifications} />
          <Kpi label="Orders today" value={kpis.salesOrdersToday} />
          <Kpi label="Service" value={kpis.openServiceTickets} />
        </View>
      )}
      <Text style={styles.section}>Approval Inbox</Text>
      {inbox.map((item) => (
        <View key={item.id} style={styles.row}>
          <Text>{item.instance?.entityType?.replace("_", " ")}</Text>
          <TouchableOpacity style={styles.approve}>
            <Text style={styles.approveText}>Review</Text>
          </TouchableOpacity>
        </View>
      ))}
    </ScrollView>
  );
}

function Kpi({ label, value }: { label: string; value: number }) {
  return (
    <View style={styles.kpi}>
      <Text style={styles.kpiValue}>{value}</Text>
      <Text style={styles.kpiLabel}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 16, backgroundColor: "#f8fafc" },
  kpiGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
    marginBottom: 20,
  },
  kpi: {
    width: "47%",
    backgroundColor: "#fff",
    padding: 14,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "#e2e8f0",
  },
  kpiValue: { fontSize: 22, fontWeight: "bold", color: "#2563eb" },
  kpiLabel: { fontSize: 11, color: "#64748b" },
  section: { fontWeight: "bold", marginBottom: 10 },
  row: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    backgroundColor: "#fff",
    padding: 12,
    borderRadius: 8,
    marginBottom: 8,
  },
  approve: {
    backgroundColor: "#2563eb",
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 6,
  },
  approveText: { color: "#fff", fontSize: 12 },
});
