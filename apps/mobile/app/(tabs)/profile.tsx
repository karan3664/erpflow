import { View, Text, TouchableOpacity, StyleSheet, Alert } from "react-native";
import { router } from "expo-router";
import { useAuthStore } from "@/stores/auth";

export default function ProfileScreen() {
  const { user, tenantSlug, signOut } = useAuthStore();

  async function logout() {
    await signOut();
    router.replace("/(auth)/login");
  }

  return (
    <View style={styles.container}>
      <Text style={styles.name}>
        {user?.firstName} {user?.lastName}
      </Text>
      <Text style={styles.email}>{user?.email}</Text>
      <Text style={styles.tenant}>Workspace: {tenantSlug}</Text>
      <TouchableOpacity
        style={styles.btn}
        onPress={() =>
          Alert.alert("Push notifications", "FCM token registered on login")
        }
      >
        <Text style={styles.btnText}>Notification settings</Text>
      </TouchableOpacity>
      <TouchableOpacity style={[styles.btn, styles.logout]} onPress={logout}>
        <Text style={styles.btnText}>Sign Out</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 24, backgroundColor: "#f8fafc" },
  name: { fontSize: 24, fontWeight: "bold", color: "#0f172a" },
  email: { color: "#64748b", marginTop: 4 },
  tenant: { color: "#94a3b8", marginTop: 8, marginBottom: 32 },
  btn: {
    backgroundColor: "#2563eb",
    padding: 16,
    borderRadius: 10,
    marginBottom: 12,
  },
  logout: { backgroundColor: "#dc2626" },
  btnText: { color: "#fff", textAlign: "center", fontWeight: "600" },
});
