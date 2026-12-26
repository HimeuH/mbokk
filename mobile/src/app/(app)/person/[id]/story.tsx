import { useLocalSearchParams, useRouter } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useMemo, useState } from "react";
import { StyleSheet, View } from "react-native";
import { useTranslations } from "use-intl";
import { Avatar, Button, Header, Loading, Screen, Text } from "@/components/ui";
import { fullName } from "@/lib/person";
import { usePerson } from "@/lib/queries";
import { storyPages } from "@/lib/story";
import { color, radius, space } from "@/theme/tokens";

/** A life, a page at a time, in large letters. */
export default function Story() {
  const id = Number(useLocalSearchParams<{ id: string }>().id);
  const t = useTranslations("Story");
  const router = useRouter();
  const { person } = usePerson(id);
  const [page, setPage] = useState(0);
  const pages = useMemo(() => storyPages(person?.bio ?? ""), [person?.bio]);
  const last = page >= pages.length - 1;
  const close = () => (router.canGoBack() ? router.back() : router.replace("/"));

  if (!person) {
    return (
      <Screen tone="brand" header={<Header back tone="brand" />}>
        <Loading />
      </Screen>
    );
  }

  return (
    <Screen
      key={page}
      tone="brand"
      header={
        <>
          <View
            accessible
            accessibilityRole="progressbar"
            accessibilityLabel={t("page", { page: page + 1, total: pages.length })}
            style={styles.bars}
          >
            {pages.map((_, i) => (
              <View key={i} style={[styles.bar, i <= page && styles.read]} />
            ))}
          </View>
          <Header back onBack={close} tone="brand" />
        </>
      }
      footer={
        <View style={styles.buttons}>
          {page > 0 && (
            <View style={styles.button}>
              <Button label={t("previous")} icon="back" tone="soft" onPress={() => setPage(page - 1)} />
            </View>
          )}
          <View style={styles.button}>
            <Button
              label={last ? t("end") : t("next")}
              icon={last ? "yes" : "next"}
              tone="yes"
              onPress={() => (last ? close() : setPage(page + 1))}
            />
          </View>
        </View>
      }
    >
      <StatusBar style="light" />
      <View style={styles.who}>
        <Avatar person={person} size={64} />
        <Text variant="heading" tone="onBrand" style={styles.name}>
          {fullName(person)}
        </Text>
      </View>
      <Text variant="story" tone="onBrand">
        {pages[page] ?? ""}
      </Text>
    </Screen>
  );
}

const styles = StyleSheet.create({
  bars: { flexDirection: "row", gap: space.xs, paddingHorizontal: space.l, paddingTop: space.s },
  bar: { flex: 1, height: 4, borderRadius: radius.full, backgroundColor: color.brandKey },
  read: { backgroundColor: color.onBrand },
  who: { flexDirection: "row", alignItems: "center", gap: space.m, marginBottom: space.l },
  name: { flex: 1 },
  buttons: { flexDirection: "row", gap: space.m },
  button: { flex: 1 },
});
