import * as Clipboard from "expo-clipboard";
import { useRouter } from "expo-router";
import { useState } from "react";
import { StyleSheet, View } from "react-native";
import { useTranslations } from "use-intl";
import { FamilyMark } from "@/components/family-mark";
import { Button, Notice, Screen, Text } from "@/components/ui";
import { inviteToken } from "@/lib/invite";
import { space } from "@/theme/tokens";

export default function Welcome() {
  const t = useTranslations("Welcome");
  const router = useRouter();
  const [pasteHelp, setPasteHelp] = useState(false);

  const openInvite = async () => {
    // The person can refuse access to the clipboard; explain it the same way.
    const token = inviteToken(await Clipboard.getStringAsync().catch(() => ""));
    if (token) router.push({ pathname: "/invite/[token]", params: { token } });
    else setPasteHelp(true);
  };

  return (
    <Screen
      footer={
        <>
          {pasteHelp && <Notice tone="yes">{t("pasteHelp")}</Notice>}
          <Button label={t("enter")} icon="me" onPress={() => router.push("/phone")} />
          <Button label={t("invited")} icon="message" tone="soft" onPress={() => void openInvite()} />
          <Button label={t("newFamily")} icon="add" tone="soft" onPress={() => router.push("/new-family")} />
        </>
      }
    >
      <View style={styles.middle}>
        <FamilyMark />
        <Text variant="title" center accessibilityRole="header">
          {t("title")}
        </Text>
        <Text tone="inkSoft" center>
          {t("body")}
        </Text>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  middle: { flex: 1, alignItems: "center", justifyContent: "center", gap: space.l, paddingVertical: space.xl },
});
