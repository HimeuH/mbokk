import { StyleSheet, View } from "react-native";
import { color, radius, space } from "@/theme/tokens";

/** How far along: a step in a flow, or digits typed in a code. */
export function Dots({ total, filled, label, tone = "light" }: { total: number; filled: number; label: string; tone?: "light" | "brand" }) {
  const ink = tone === "brand" ? color.onBrand : color.brand;
  return (
    <View accessible accessibilityRole="progressbar" accessibilityLabel={label} style={styles.row}>
      {Array.from({ length: total }, (_, i) => (
        <View key={i} style={[styles.dot, { borderColor: ink }, i < filled && { backgroundColor: ink }]} />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", gap: space.m, alignItems: "center", justifyContent: "center" },
  dot: { width: 18, height: 18, borderRadius: radius.full, borderWidth: 2.5 },
});
