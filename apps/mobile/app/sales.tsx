import { useEffect, useState } from "react";
import { View, Text, StyleSheet, ScrollView } from "react-native";
import { api } from "@/lib/api";

export default function SalesScreen() {
  const [data, setData] = useState<{
    todayCollection: number;
    orders: { id: string; customer?: { name: string } }[];
  } | null>(null);

  useEffect(() => {
    api<{
      todayCollection: number;
      orders: { id: string; customer?: { name: string } }[];
    }>("GET", "/mobile/sales")
      .then(setData)
      .catch(() => {});
  }, []);

  return (
    <ScrollView style={styles.container}>
      <Text style={styles.kpi}>
        Today&apos;s collection: ₹{data?.todayCollection ?? 0}
      </Text>
      <Text style={styles.section}>Recent Orders</Text>
      {data?.orders.map((o) => (
        <View key={o.id} style={styles.row}>
          <Text>{o.customer?.name ?? "Walk-in"}</Text>
        </View>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 16, backgroundColor: "#f8fafc" },
  kpi: {
    fontSize: 18,
    fontWeight: "bold",
    color: "#16a34a",
    marginBottom: 16,
  },
  section: { fontWeight: "bold", marginBottom: 8 },
  row: {
    backgroundColor: "#fff",
    padding: 12,
    borderRadius: 8,
    marginBottom: 6,
  },
});
