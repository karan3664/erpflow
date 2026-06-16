import { useEffect, useState } from "react";
import { View, Text, StyleSheet, ScrollView } from "react-native";
import { api } from "@/lib/api";

export default function CrmScreen() {
  const [data, setData] = useState<{
    leads: { firstName: string; lastName: string; status: string }[];
    customers: { name: string }[];
    openOpportunities: number;
  } | null>(null);

  useEffect(() => {
    api<{
      leads: { firstName: string; lastName: string; status: string }[];
      customers: { name: string }[];
      openOpportunities: number;
    }>("GET", "/mobile/crm")
      .then(setData)
      .catch(() => {});
  }, []);

  return (
    <ScrollView style={styles.container}>
      <Text style={styles.meta}>
        Open opportunities: {data?.openOpportunities ?? 0}
      </Text>
      <Text style={styles.section}>Recent Leads</Text>
      {data?.leads.map((l, i) => (
        <View key={i} style={styles.row}>
          <Text>
            {l.firstName} {l.lastName}
          </Text>
          <Text style={styles.badge}>{l.status}</Text>
        </View>
      ))}
      <Text style={styles.section}>Customers</Text>
      {data?.customers.map((c, i) => (
        <Text key={i} style={styles.row}>
          {c.name}
        </Text>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 16, backgroundColor: "#f8fafc" },
  meta: { fontWeight: "600", marginBottom: 16 },
  section: { fontSize: 16, fontWeight: "bold", marginTop: 12, marginBottom: 8 },
  row: {
    backgroundColor: "#fff",
    padding: 12,
    borderRadius: 8,
    marginBottom: 6,
    flexDirection: "row",
    justifyContent: "space-between",
  },
  badge: { color: "#2563eb", fontSize: 12 },
});
