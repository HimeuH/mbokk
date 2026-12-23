import { Tabs } from "expo-router";
import { useWindowDimensions } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useTranslations } from "use-intl";
import { Icon, type IconName } from "@/components/ui";
import { useCurrentFamily } from "@/lib/current-family";
import { pendingCount } from "@/lib/query-options";
import { color, font, type } from "@/theme/tokens";

const icon = (name: IconName) =>
  function TabIcon({ focused }: { focused: boolean }) {
    return <Icon name={name} size={28} tone={focused ? "brand" : "inkSoft"} />;
  };

export default function TabsLayout() {
  const t = useTranslations("Tabs");
  const { tree } = useCurrentFamily();
  const { fontScale } = useWindowDimensions();
  const { bottom } = useSafeAreaInsets();
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: color.brand,
        tabBarInactiveTintColor: color.inkSoft,
        tabBarLabelStyle: type.small,
        tabBarLabelPosition: "below-icon",
        tabBarStyle: {
          backgroundColor: color.bg,
          borderTopColor: color.line,
          // Grows with the phone's text size, or the words are cut off.
          height: 44 + type.small.lineHeight * fontScale + bottom,
        },
        sceneStyle: { backgroundColor: color.bg },
      }}
    >
      <Tabs.Screen name="index" options={{ title: t("family"), tabBarIcon: icon("home") }} />
      <Tabs.Screen name="tree" options={{ title: t("tree"), tabBarIcon: icon("tree") }} />
      <Tabs.Screen name="add" options={{ title: t("add"), tabBarIcon: icon("add") }} />
      <Tabs.Screen
        name="me"
        options={{
          title: t("me"),
          tabBarIcon: icon("me"),
          tabBarBadge: pendingCount(tree) || undefined,
          tabBarBadgeStyle: { backgroundColor: color.brand, color: color.onBrand, fontFamily: font.semibold },
        }}
      />
    </Tabs>
  );
}
