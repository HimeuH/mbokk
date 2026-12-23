import type { ComponentRef, Ref } from "react";
import { StyleSheet, TextInput, View, type TextInputProps } from "react-native";
import { color, radius, space, touch, type } from "@/theme/tokens";
import { Text } from "./text";

interface FieldProps extends TextInputProps {
  label: string;
  error?: string;
  ref?: Ref<ComponentRef<typeof TextInput>>;
}

export function Field({ label, error, ...input }: FieldProps) {
  return (
    <View style={styles.box}>
      <Text variant="label">{label}</Text>
      <TextInput
        accessibilityLabel={label}
        placeholderTextColor={color.inkSoft}
        selectionColor={color.brand}
        {...input}
        style={[styles.input, !!error && { borderColor: color.no }, input.multiline && styles.multiline, input.style]}
      />
      {error && <Notice tone="no">{error}</Notice>}
    </View>
  );
}

/** A short message in the page: something went wrong, or went through. */
export function Notice({ tone, children }: { tone: "no" | "yes"; children: string }) {
  return (
    <View
      accessibilityRole="alert"
      accessibilityLiveRegion="polite"
      style={[styles.notice, { backgroundColor: tone === "no" ? color.noTint : color.yesTint }]}
    >
      <Text tone={tone}>{children}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  box: { gap: space.s },
  input: {
    ...type.body,
    lineHeight: undefined,
    color: color.ink,
    minHeight: touch.base,
    borderWidth: 1.5,
    borderColor: color.lineStrong,
    borderRadius: radius.m,
    paddingHorizontal: space.l,
    paddingVertical: space.m,
    backgroundColor: color.bg,
  },
  multiline: { minHeight: 140, textAlignVertical: "top" },
  notice: { borderRadius: radius.m, padding: space.m },
});
