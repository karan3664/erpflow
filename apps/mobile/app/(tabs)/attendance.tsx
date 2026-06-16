import { useState } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Alert,
  ActivityIndicator,
} from "react-native";
import * as Location from "expo-location";
import { api } from "@/lib/api";
import { syncEngine } from "@/sync/sync-engine";

export default function AttendanceScreen() {
  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState<string | null>(null);

  async function getLocation() {
    const { status: perm } = await Location.requestForegroundPermissionsAsync();
    if (perm !== "granted") {
      throw new Error("Location permission required for geo attendance");
    }
    const loc = await Location.getCurrentPositionAsync({});
    return { latitude: loc.coords.latitude, longitude: loc.coords.longitude };
  }

  async function checkIn(offline = false) {
    setLoading(true);
    try {
      const coords = await getLocation();
      if (offline) {
        syncEngine.enqueue({
          type: "CREATE",
          module: "hrms",
          endpoint: "/mobile/attendance/check-in",
          payload: coords,
        });
        setStatus("Check-in queued for sync");
        return;
      }
      await api("POST", "/mobile/attendance/check-in", coords);
      setStatus("Checked in successfully");
    } catch (e) {
      const msg = (e as { message?: string }).message ?? "Check-in failed";
      Alert.alert("Error", msg);
    } finally {
      setLoading(false);
    }
  }

  async function checkOut() {
    setLoading(true);
    try {
      await api("POST", "/mobile/attendance/check-out", {});
      setStatus("Checked out successfully");
    } catch (e) {
      Alert.alert("Error", (e as { message?: string }).message ?? "Failed");
    } finally {
      setLoading(false);
    }
  }

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Geo Attendance</Text>
      <Text style={styles.hint}>
        Uses GPS coordinates for check-in verification
      </Text>
      {status && <Text style={styles.status}>{status}</Text>}
      {loading ? (
        <ActivityIndicator size="large" color="#2563eb" />
      ) : (
        <>
          <TouchableOpacity style={styles.btn} onPress={() => checkIn(false)}>
            <Text style={styles.btnText}>Check In</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.btn, styles.btnSecondary]}
            onPress={() => checkIn(true)}
          >
            <Text style={styles.btnText}>Offline Check In</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.btn, styles.btnOutline]}
            onPress={checkOut}
          >
            <Text style={[styles.btnText, styles.outlineText]}>Check Out</Text>
          </TouchableOpacity>
          <Text style={styles.pending}>
            Pending sync: {syncEngine.pendingCount}
          </Text>
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 24, backgroundColor: "#f8fafc" },
  title: { fontSize: 22, fontWeight: "bold", color: "#0f172a" },
  hint: { color: "#64748b", marginTop: 8, marginBottom: 24 },
  status: { color: "#16a34a", marginBottom: 16, fontWeight: "600" },
  btn: {
    backgroundColor: "#2563eb",
    padding: 16,
    borderRadius: 10,
    marginBottom: 12,
  },
  btnSecondary: { backgroundColor: "#0f172a" },
  btnOutline: {
    backgroundColor: "transparent",
    borderWidth: 1,
    borderColor: "#2563eb",
  },
  btnText: { color: "#fff", textAlign: "center", fontWeight: "600" },
  outlineText: { color: "#2563eb" },
  pending: { marginTop: 24, color: "#64748b", textAlign: "center" },
});
