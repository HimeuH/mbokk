import type { ReactNode } from "react";
import { ActivityIndicator, StyleSheet, View } from "react-native";
import { useTranslations } from "use-intl";
import { color, radius, space } from "@/theme/tokens";
import { Button } from "./button";
import { Icon, type IconName } from "./icon";
import { Text } from "./text";

export function Loading() {
  const t = useTranslations("Common");
  return (
    <View style={styles.box} accessibilityLabel={t("loading")} accessibilityRole="progressbar">
      <ActivityIndicator size="large" color={color.brand} />
    </View>
  );
}

export function Empty({ icon, title, body, children }: { icon: IconName; title: string; body?: string; children?: ReactNode }) {
  return (
    <View style={styles.box}>
      <View style={styles.disc}>
        <Icon name={icon} size={44} tone="brand" />
      </View>
      <Text variant="heading" center>
        {title}
      </Text>
      {body && (
        <Text tone="inkSoft" center>
          {body}
        </Text>
      )}
      {children}
    </View>
  );
}

export function LoadError({ message, onRetry }: { message?: string; onRetry: () => void }) {
  const t = useTranslations("Common");
  return (
    <Empty icon="retry" title={message ?? t("loadError")}>
      <Button label={t("retry")} icon="retry" onPress={onRetry} />
    </Empty>
  );
}

const styles = StyleSheet.create({
  box: { flex: 1, minHeight: 260, alignItems: "center", justifyContent: "center", gap: space.l, padding: space.l },
  disc: {
    width: 96,
    height: 96,
    borderRadius: radius.full,
    backgroundColor: color.brandTint,
    alignItems: "center",
    justifyContent: "center",
  },
});
