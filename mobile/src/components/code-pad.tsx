import { useState, type ReactNode } from "react";
import { ActivityIndicator, StyleSheet, View } from "react-native";
import { useTranslations } from "use-intl";
import { Dots, Keypad, Text } from "@/components/ui";
import { color, space } from "@/theme/tokens";

const LENGTH = 4;

interface CodePadProps {
  title: string;
  body?: string;
  error?: string | null;
  busy?: boolean;
  /** Called with the four digits; they are then cleared. */
  onCode: (code: string) => void;
  help?: ReactNode;
}

/** The secret code, on the indigo screen. The digits are never shown or kept. */
export function CodePad({ title, body, error, busy, onCode, help }: CodePadProps) {
  const t = useTranslations("Code");
  const [code, setCode] = useState("");

  const add = (digit: string) => {
    if (busy) return;
    const next = code + digit;
    if (next.length < LENGTH) return setCode(next);
    setCode("");
    onCode(next);
  };

  return (
    <View style={styles.box}>
      <View style={styles.top}>
        <Text variant="title" tone="onBrand" center>
          {title}
        </Text>
        {body && (
          <Text tone="onBrandSoft" center>
            {body}
          </Text>
        )}
        {busy ? (
          <ActivityIndicator color={color.onBrand} />
        ) : (
          <Dots total={LENGTH} filled={code.length} tone="brand" label={t("typed", { count: code.length })} />
        )}
        {error && (
          <View accessibilityRole="alert" style={styles.error}>
            <Text tone="no" center>
              {error}
            </Text>
          </View>
        )}
      </View>
      <Keypad tone="brand" onDigit={add} onErase={() => setCode(code.slice(0, -1))} start={help} />
    </View>
  );
}

const styles = StyleSheet.create({
  box: { flex: 1, justifyContent: "space-between", gap: space.xl },
  top: { alignItems: "center", gap: space.l, paddingTop: space.xl, flexGrow: 1, justifyContent: "center" },
  error: { backgroundColor: color.noTint, borderRadius: 16, padding: space.m, alignSelf: "stretch" },
});
