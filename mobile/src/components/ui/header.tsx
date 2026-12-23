import { useRouter } from "expo-router";
import type { ReactNode } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { useTranslations } from "use-intl";
import { space, touch } from "@/theme/tokens";
import { Icon } from "./icon";
import { Text } from "./text";

interface HeaderProps {
  title?: string;
  back?: boolean;
  onBack?: () => void;
  action?: ReactNode;
  tone?: "light" | "brand";
}

export function Header({ title, back, onBack, action, tone = "light" }: HeaderProps) {
  const router = useRouter();
  const t = useTranslations("Common");
  const ink = tone === "brand" ? "onBrand" : "ink";
  // A shared link can open a screen with nothing behind it.
  const goBack = onBack ?? (() => (router.canGoBack() ? router.back() : router.replace("/")));
  return (
    <View style={styles.bar}>
      {back && (
        <Pressable accessibilityRole="button" accessibilityLabel={t("back")} onPress={goBack} style={styles.back}>
          <Icon name="back" size={28} tone={ink} />
        </Pressable>
      )}
      <View style={styles.title}>
        {title && (
          <Text variant="title" tone={ink} accessibilityRole="header">
            {title}
          </Text>
        )}
      </View>
      {action}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: "row",
    alignItems: "center",
    gap: space.s,
    minHeight: touch.base,
    paddingHorizontal: space.l,
    paddingVertical: space.s,
    width: "100%",
    maxWidth: 560,
    alignSelf: "center",
  },
  back: { width: touch.min, height: touch.min, marginStart: -space.m, alignItems: "center", justifyContent: "center" },
  title: { flex: 1 },
});
