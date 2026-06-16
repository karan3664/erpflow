import { useEffect, useState } from "react";
import { View, Text, StyleSheet, ScrollView } from "react-native";
import { api } from "@/lib/api";

export default function ServiceScreen() {
  const [tickets, setTickets] = useState<
    { id: string; ticketNumber: string; title: string; status: string }[]
  >([]);

  useEffect(() => {
    api<{ id: string; ticketNumber: string; title: string; status: string }[]>(
      "GET",
      "/mobile/service/tickets",
    )
      .then(setTickets)
      .catch(() => {});
  }, []);

  return (
    <ScrollView style={styles.container}>
      {tickets.map((t) => (
        <View key={t.id} style={styles.card}>
          <Text style={styles.number}>{t.ticketNumber}</Text>
          <Text style={styles.title}>{t.title}</Text>
          <Text style={styles.status}>{t.status}</Text>
        </View>
      ))}
      {tickets.length === 0 && (
        <Text style={styles.empty}>No open service tickets</Text>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 16, backgroundColor: "#f8fafc" },
  card: {
    backgroundColor: "#fff",
    padding: 14,
    borderRadius: 10,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: "#e2e8f0",
  },
  number: { fontSize: 12, color: "#64748b" },
  title: { fontSize: 16, fontWeight: "600", marginTop: 4 },
  status: { color: "#2563eb", marginTop: 4, fontSize: 12 },
  empty: { color: "#94a3b8", textAlign: "center", marginTop: 40 },
});
