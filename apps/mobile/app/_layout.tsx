import { useEffect } from "react";
import { Stack, useRouter, useSegments } from "expo-router";
import { useAuthStore } from "@/stores/auth";

export default function RootLayout() {
  const { user, isHydrated, hydrate } = useAuthStore();
  const segments = useSegments();
  const router = useRouter();

  useEffect(() => {
    void hydrate();
  }, [hydrate]);

  useEffect(() => {
    if (!isHydrated) return;
    const inAuth = segments[0] === "(auth)";
    if (!user && !inAuth) {
      router.replace("/(auth)/login");
    } else if (user && inAuth) {
      router.replace("/(tabs)");
    }
  }, [user, isHydrated, segments, router]);

  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="(auth)/login" />
      <Stack.Screen name="(tabs)" />
      <Stack.Screen name="crm" options={{ headerShown: true, title: "CRM" }} />
      <Stack.Screen
        name="sales"
        options={{ headerShown: true, title: "Sales" }}
      />
      <Stack.Screen
        name="service"
        options={{ headerShown: true, title: "Service" }}
      />
      <Stack.Screen
        name="approvals"
        options={{ headerShown: true, title: "Approvals" }}
      />
    </Stack>
  );
}
