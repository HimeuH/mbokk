import { ActivityIndicator, Pressable, StyleSheet, View } from "react-native";
import { color, radius, space, touch, type ColorName } from "@/theme/tokens";
import { Icon, type IconName } from "./icon";
import { Text } from "./text";

const tones = {
  brand: { bg: "brand", ink: "onBrand" },
  soft: { bg: "brandTint", ink: "brand" },
  yes: { bg: "yes", ink: "onYes" },
  no: { bg: "no", ink: "onNo" },
} satisfies Record<string, { bg: ColorName; ink: ColorName }>;

export type ButtonTone = keyof typeof tones;

interface ButtonProps {
  label: string;
  icon: IconName;
  onPress: () => void;
  tone?: ButtonTone;
  disabled?: boolean;
  busy?: boolean;
}

/** Full-width action. Always an icon and a word. */
export function Button({ label, icon, onPress, tone = "brand", disabled, busy }: ButtonProps) {
  const { bg, ink } = tones[tone];
  const off = disabled || busy;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: !!off, busy: !!busy }}
      disabled={off}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        { backgroundColor: color[bg] },
        (pressed || disabled) && styles.faded,
      ]}
    >
      {busy ? <ActivityIndicator color={color[ink]} /> : <Icon name={icon} tone={ink} />}
      <Text variant="label" tone={ink} style={styles.label}>
        {label}
      </Text>
    </Pressable>
  );
}

interface IconButtonProps {
  icon: IconName;
  label: string;
  onPress: () => void;
  tone?: ButtonTone;
  size?: number;
  disabled?: boolean;
  /** Print the label under the circle. Only back and close may go without. */
  showLabel?: boolean;
  labelTone?: ColorName;
}

export function IconButton({
  icon,
  label,
  onPress,
  tone = "soft",
  size = touch.min,
  disabled,
  showLabel,
  labelTone = "ink",
}: IconButtonProps) {
  const { bg, ink } = tones[tone];
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: !!disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [styles.iconWrap, (pressed || disabled) && styles.faded]}
    >
      <View style={[styles.circle, { width: size, height: size, backgroundColor: color[bg] }]}>
        <Icon name={icon} tone={ink} size={Math.round(size * 0.48)} />
      </View>
      {showLabel && <Text variant="label" tone={labelTone}>
          {label}
        </Text>}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    minHeight: touch.base,
    borderRadius: radius.full,
    paddingHorizontal: space.xl,
    paddingVertical: space.m,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: space.m,
  },
  label: { flexShrink: 1, textAlign: "center" },
  faded: { opacity: 0.5 },
  iconWrap: { alignItems: "center", gap: space.xs, minWidth: touch.min },
  circle: { borderRadius: radius.full, alignItems: "center", justifyContent: "center" },
});
