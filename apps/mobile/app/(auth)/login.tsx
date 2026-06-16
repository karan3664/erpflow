import { useState } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Alert,
  ActivityIndicator,
} from "react-native";
import { router } from "expo-router";
import * as LocalAuthentication from "expo-local-authentication";
import * as SecureStore from "expo-secure-store";
import { useAuthStore } from "@/stores/auth";

const BIOMETRIC_KEY = "erpflow_biometric_enabled";

export default function LoginScreen() {
  const { signIn, isLoading } = useAuthStore();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [tenantSlug, setTenantSlug] = useState("");

  async function handleLogin() {
    try {
      await signIn(tenantSlug.trim(), email.trim(), password);
      router.replace("/(tabs)");
    } catch (e) {
      const msg = (e as { message?: string }).message ?? "Login failed";
      Alert.alert("Sign in failed", msg);
    }
  }

  async function enableBiometric() {
    const compatible = await LocalAuthentication.hasHardwareAsync();
    if (!compatible) {
      Alert.alert("Biometrics unavailable on this device");
      return;
    }
    const enrolled = await LocalAuthentication.isEnrolledAsync();
    if (!enrolled) {
      Alert.alert("No biometrics enrolled");
      return;
    }
    await SecureStore.setItemAsync(BIOMETRIC_KEY, "true");
    Alert.alert("Biometric unlock enabled");
  }

  async function biometricUnlock() {
    const enabled = await SecureStore.getItemAsync(BIOMETRIC_KEY);
    if (enabled !== "true") return;
    const result = await LocalAuthentication.authenticateAsync({
      promptMessage: "Unlock ERPFlow",
    });
    if (result.success) {
      router.replace("/(tabs)");
    }
  }

  return (
    <View style={styles.container}>
      <Text style={styles.title}>ERPFlow</Text>
      <Text style={styles.subtitle}>Sign in to your workspace</Text>
      <TextInput
        style={styles.input}
        placeholder="Workspace slug"
        placeholderTextColor="#64748b"
        value={tenantSlug}
        onChangeText={setTenantSlug}
        autoCapitalize="none"
      />
      <TextInput
        style={styles.input}
        placeholder="Email"
        placeholderTextColor="#64748b"
        value={email}
        onChangeText={setEmail}
        keyboardType="email-address"
        autoCapitalize="none"
      />
      <TextInput
        style={styles.input}
        placeholder="Password"
        placeholderTextColor="#64748b"
        value={password}
        onChangeText={setPassword}
        secureTextEntry
      />
      <TouchableOpacity
        style={styles.button}
        onPress={handleLogin}
        disabled={isLoading}
      >
        {isLoading ? (
          <ActivityIndicator color="#fff" />
        ) : (
          <Text style={styles.buttonText}>Sign In</Text>
        )}
      </TouchableOpacity>
      <TouchableOpacity style={styles.link} onPress={enableBiometric}>
        <Text style={styles.linkText}>Enable biometric unlock</Text>
      </TouchableOpacity>
      <TouchableOpacity style={styles.link} onPress={biometricUnlock}>
        <Text style={styles.linkText}>Unlock with biometrics</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: "center",
    padding: 24,
    backgroundColor: "#0f172a",
  },
  title: {
    fontSize: 32,
    fontWeight: "bold",
    color: "#fff",
    textAlign: "center",
  },
  subtitle: {
    fontSize: 16,
    color: "#94a3b8",
    textAlign: "center",
    marginBottom: 32,
  },
  input: {
    backgroundColor: "#1e293b",
    color: "#fff",
    padding: 14,
    borderRadius: 10,
    marginBottom: 12,
    fontSize: 16,
  },
  button: {
    backgroundColor: "#2563eb",
    padding: 16,
    borderRadius: 10,
    marginTop: 8,
    minHeight: 52,
    justifyContent: "center",
  },
  buttonText: {
    color: "#fff",
    textAlign: "center",
    fontSize: 16,
    fontWeight: "600",
  },
  link: { marginTop: 16, alignItems: "center" },
  linkText: { color: "#60a5fa", fontSize: 14 },
});
