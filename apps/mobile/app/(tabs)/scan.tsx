import { useState } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
} from "react-native";
import { api } from "@/lib/api";

type StockResult = {
  product?: { name: string; sku: string };
  stock?: { quantity: number };
};

export default function ScanScreen() {
  const [code, setCode] = useState("");
  const [result, setResult] = useState<StockResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function lookup() {
    setError(null);
    setResult(null);
    try {
      const data = await api<StockResult>("GET", `/mobile/barcode/${code}`);
      setResult(data);
    } catch (e) {
      setError((e as { message?: string }).message ?? "Not found");
    }
  }

  return (
    <ScrollView style={styles.container}>
      <Text style={styles.title}>Barcode / QR Lookup</Text>
      <Text style={styles.hint}>
        Scan with device camera or enter code manually
      </Text>
      <TextInput
        style={styles.input}
        placeholder="Enter barcode"
        value={code}
        onChangeText={setCode}
        autoCapitalize="none"
      />
      <TouchableOpacity style={styles.btn} onPress={lookup}>
        <Text style={styles.btnText}>Look Up Stock</Text>
      </TouchableOpacity>
      {error && <Text style={styles.error}>{error}</Text>}
      {result?.product && (
        <View style={styles.card}>
          <Text style={styles.productName}>{result.product.name}</Text>
          <Text style={styles.sku}>SKU: {result.product.sku}</Text>
          {result.stock && (
            <Text style={styles.qty}>Qty: {Number(result.stock.quantity)}</Text>
          )}
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 24, backgroundColor: "#f8fafc" },
  title: { fontSize: 22, fontWeight: "bold", color: "#0f172a" },
  hint: { color: "#64748b", marginVertical: 8 },
  input: {
    backgroundColor: "#fff",
    borderWidth: 1,
    borderColor: "#e2e8f0",
    padding: 14,
    borderRadius: 10,
    marginVertical: 12,
  },
  btn: {
    backgroundColor: "#2563eb",
    padding: 16,
    borderRadius: 10,
  },
  btnText: { color: "#fff", textAlign: "center", fontWeight: "600" },
  error: { color: "#dc2626", marginTop: 16 },
  card: {
    marginTop: 20,
    backgroundColor: "#fff",
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#e2e8f0",
  },
  productName: { fontSize: 18, fontWeight: "bold" },
  sku: { color: "#64748b", marginTop: 4 },
  qty: { marginTop: 8, fontSize: 16, color: "#2563eb" },
});
