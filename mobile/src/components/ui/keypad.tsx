import type { ReactNode } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { useTranslations } from "use-intl";
import { color, radius, space, touch } from "@/theme/tokens";
import { Icon } from "./icon";
import { Text } from "./text";

const DIGITS = ["1", "2", "3", "4", "5", "6", "7", "8", "9"];

interface KeypadProps {
  onDigit: (digit: string) => void;
  onErase: () => void;
  tone?: "light" | "brand";
  /** Bottom corners around the 0. The erase key goes last unless replaced. */
  start?: ReactNode;
  end?: ReactNode;
}

/** Big number keys, like dialling. Digits stay left to right in every language. */
export function Keypad({ onDigit, onErase, tone = "light", start, end }: KeypadProps) {
  const t = useTranslations("Common");
  const ink = tone === "brand" ? "onBrand" : "ink";
  const key = (digit: string) => (
    <Pressable
      key={digit}
      accessibilityRole="button"
      accessibilityLabel={digit}
      onPress={() => onDigit(digit)}
      style={({ pressed }) => [
        styles.key,
        { backgroundColor: tone === "brand" ? color.brandKey : color.surface },
        pressed && styles.pressed,
      ]}
    >
      <Text variant="title" tone={ink} maxFontSizeMultiplier={1.4}>
        {digit}
      </Text>
    </Pressable>
  );
  return (
    <View style={styles.pad}>
      {DIGITS.map(key)}
      <View style={styles.slot}>{start}</View>
      {key("0")}
      {end ?? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t("erase")}
          onPress={onErase}
          style={({ pressed }) => [styles.slot, pressed && styles.pressed]}
        >
          <Icon name="erase" size={30} tone={ink} />
        </Pressable>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  pad: { direction: "ltr", flexDirection: "row", flexWrap: "wrap", justifyContent: "space-between", rowGap: space.s },
  key: {
    width: "31.5%",
    minHeight: touch.base,
    borderRadius: radius.m,
    alignItems: "center",
    justifyContent: "center",
  },
  slot: { width: "31.5%", minHeight: touch.base, alignItems: "center", justifyContent: "center" },
  pressed: { opacity: 0.5 },
});
