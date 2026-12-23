import type { ReactNode } from "react";
import { KeyboardAvoidingView, Platform, RefreshControl, ScrollView, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { color, space } from "@/theme/tokens";

interface ScreenProps {
  children: ReactNode;
  /** Stays above the content, e.g. <Header />. */
  header?: ReactNode;
  /** The screen's one main action, kept at the bottom within thumb reach. */
  footer?: ReactNode;
  tone?: "light" | "brand";
  /** Set when a tab bar already sits below the screen. */
  inTabs?: boolean;
  onRefresh?: () => void;
  refreshing?: boolean;
  /** The content is a list that scrolls by itself. */
  list?: boolean;
}

export function Screen({ children, header, footer, tone = "light", inTabs, onRefresh, refreshing, list }: ScreenProps) {
  const insets = useSafeAreaInsets();
  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === "ios" ? "padding" : undefined}
      style={[
        styles.fill,
        {
          backgroundColor: tone === "brand" ? color.brand : color.bg,
          paddingTop: insets.top,
          paddingBottom: inTabs ? 0 : insets.bottom,
        },
      ]}
    >
      {header}
      {list ? (
        <View style={[styles.fill, styles.list]}>{children}</View>
      ) : (
      <ScrollView
        style={styles.fill}
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        refreshControl={
          onRefresh ? <RefreshControl refreshing={!!refreshing} onRefresh={onRefresh} tintColor={color.brand} /> : undefined
        }
      >
        {children}
      </ScrollView>
      )}
      {footer && <View style={styles.footer}>{footer}</View>}
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  content: { flexGrow: 1, paddingHorizontal: space.l, paddingBottom: space.xl, width: "100%", maxWidth: 560, alignSelf: "center" },
  list: { width: "100%", maxWidth: 560, alignSelf: "center" },
  footer: { paddingHorizontal: space.l, paddingVertical: space.m, gap: space.m, width: "100%", maxWidth: 560, alignSelf: "center" },
});
