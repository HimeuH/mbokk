import { useQuery } from "@tanstack/react-query";
import { useRouter } from "expo-router";
import { useState } from "react";
import { StyleSheet, View } from "react-native";
import { useTranslations } from "use-intl";
import { Button, Header, Icon, IconDisc, LoadError, Loading, Notice, Row, Screen, Text } from "@/components/ui";
import { useCurrentFamily } from "@/lib/current-family";
import { readablePhone } from "@/lib/phone";
import { pendingCount, userQuery } from "@/lib/query-options";
import { useSession } from "@/lib/session";
import { space } from "@/theme/tokens";

export default function Me() {
  const t = useTranslations("Me");
  const router = useRouter();
  const { signOut } = useSession();
  const { tree } = useCurrentFamily();
  const user = useQuery(userQuery);
  const [leaving, setLeaving] = useState(false);

  if (!user.data) {
    return (
      <Screen
        inTabs
        header={<Header title={t("title")} />}
        // Always a way out, even when the server can't be reached.
        footer={<Button label={t("leave")} icon="leave" tone="soft" onPress={() => void signOut()} />}
      >
        {user.isError ? <LoadError onRetry={() => void user.refetch()} /> : <Loading />}
      </Screen>
    );
  }

  const { name, phone, has_pin: hasCode } = user.data;
  if (leaving) {
    return (
      <Screen
        inTabs
        header={<Header back onBack={() => setLeaving(false)} title={t("leave")} />}
        footer={
          <>
            <Button label={t("stay")} icon="back" tone="soft" onPress={() => setLeaving(false)} />
            <Button label={t("leave")} icon="leave" tone="no" onPress={() => void signOut()} />
          </>
        }
      >
        <View style={styles.leave}>
          <IconDisc name="leave" size={96} />
          <Text variant="heading" center>
            {t("leaveBody")}
          </Text>
          {!hasCode && <Notice tone="no">{t("leaveNoCode")}</Notice>}
        </View>
      </Screen>
    );
  }

  const manages = tree?.role === "owner" || tree?.role === "admin";
  const waiting = pendingCount(tree);
  const next = <Icon name="next" tone="inkSoft" />;
  return (
    <Screen inTabs header={<Header title={t("title")} />}>
      <View style={styles.who}>
        <Text variant="heading">{name ?? readablePhone(phone)}</Text>
        {name && <Text tone="inkSoft">{readablePhone(phone)}</Text>}
      </View>
      {!hasCode && (
        <Row
          lead={<IconDisc name="lock" />}
          title={t("createCode")}
          subtitle={t("createCodeBody")}
          trailing={next}
          onPress={() => router.push("/choose-code")}
        />
      )}
      {manages && (
        <>
          <Row
            lead={<IconDisc name="review" />}
            title={t("review")}
            subtitle={waiting ? t("waiting", { count: waiting }) : t("nothingWaiting")}
            trailing={next}
            onPress={() => router.push("/review")}
          />
          <Row lead={<IconDisc name="message" />} title={t("invite")} subtitle={tree?.name} trailing={next} onPress={() => router.push("/members")} />
        </>
      )}
      <Row lead={<IconDisc name="leave" />} title={t("leave")} trailing={next} onPress={() => setLeaving(true)} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  who: { paddingBottom: space.l, gap: space.xs },
  leave: { alignItems: "center", gap: space.l, paddingTop: space.xl },
});
