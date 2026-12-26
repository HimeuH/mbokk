import type { ReactNode } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { color, space, touch } from "@/theme/tokens";
import { Text } from "./text";

interface RowProps {
  lead: ReactNode;
  title: string;
  subtitle?: string | null;
  trailing?: ReactNode;
  onPress?: () => void;
  selected?: boolean;
}

/** One line of a list: a face or icon, a name, something small. */
export function Row({ lead, title, subtitle, trailing, onPress, selected }: RowProps) {
  const content = (
    <>
      {lead}
      <View style={styles.text}>
        <Text variant="heading">{title}</Text>
        {subtitle && (
          <Text variant="small" tone="inkSoft">
            {subtitle}
          </Text>
        )}
      </View>
      {trailing}
    </>
  );
  if (!onPress) return <View style={styles.row}>{content}</View>;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={[title, subtitle].filter(Boolean).join(", ")}
      accessibilityState={selected === undefined ? undefined : { selected }}
      onPress={onPress}
      style={({ pressed }) => [styles.row, pressed && { backgroundColor: color.surface }]}
    >
      {content}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: space.m,
    minHeight: touch.large,
    paddingVertical: space.s,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: color.line,
  },
  text: { flex: 1 },
});
