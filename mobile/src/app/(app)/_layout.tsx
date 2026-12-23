import { Stack } from "expo-router";
import { CurrentFamilyProvider } from "@/lib/current-family";
import { color } from "@/theme/tokens";

export default function Layout() {
  return (
    <CurrentFamilyProvider>
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: color.bg } }}>
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="person/[id]/story" options={{ animation: "fade" }} />
      </Stack>
    </CurrentFamilyProvider>
  );
}
