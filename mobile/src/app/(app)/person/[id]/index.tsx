import * as Linking from "expo-linking";
import { useLocalSearchParams, useRouter } from "expo-router";
import { Platform, Share, StyleSheet, View } from "react-native";
import { useTranslations } from "use-intl";
import { Face } from "@/components/face";
import { Avatar, Button, Empty, Header, Icon, IconButton, LoadError, Loading, Screen, Text } from "@/components/ui";
import { ApiError } from "@/lib/api";
import { fullName, lifeDates, otherName } from "@/lib/person";
import { usePerson } from "@/lib/queries";
import type { Person } from "@/lib/types";
import { space } from "@/theme/tokens";

const profileUrl = (person: Person) => `${process.env.EXPO_PUBLIC_WEB_URL}/people/${person.id}`;

function share(person: Person) {
  const url = profileUrl(person);
  const message = fullName(person);
  // iOS takes the link apart from the text; Android only sends the text.
  void Share.share(Platform.OS === "ios" ? { message, url } : { message: `${message}\n${url}` }).catch(() => undefined);
}

export default function PersonScreen() {
  const id = Number(useLocalSearchParams<{ id: string }>().id);
  const t = useTranslations("Person");
  const router = useRouter();
  const { person, relatives, inFamily, isError, error, retry } = usePerson(id);

  if (!person) {
    const hidden = error instanceof ApiError && error.status === 404;
    return (
      <Screen header={<Header back />}>
        {!isError ? <Loading /> : hidden ? <Empty icon="lock" title={t("notFound")} /> : <LoadError onRetry={retry} />}
      </Screen>
    );
  }

  // Pushed, so the back arrow retraces the path through the family.
  const open = (other: Person) => router.push({ pathname: "/person/[id]", params: { id: other.id } });
  const arabic = otherName(person);
  const dates = lifeDates(person, t);
  const groups = relatives && [
    {
      title: t("parents"),
      people: relatives.parents,
      role: (p: Person) => (p.gender === "female" ? t("mother") : t("father")),
    },
    {
      title: t("spouses"),
      people: relatives.spouses,
      role: (p: Person) => (p.gender === "female" ? t("wife") : t("husband")),
    },
    { title: t("children"), people: relatives.children, role: () => undefined },
  ].filter(({ people }) => people.length > 0);

  return (
    <Screen
      header={
        <Header
          back
          action={
            // The link and the poster are public pages: useless for a private person.
            person.is_public && (
              <View style={styles.actions}>
                <IconButton icon="picture" label={t("poster")} showLabel onPress={() => void Linking.openURL(profileUrl(person))} />
                <IconButton icon="share" label={t("share")} showLabel onPress={() => share(person)} />
              </View>
            )
          }
        />
      }
    >
      <View style={styles.who}>
        <Avatar person={person} size={132} />
        <Text variant="title" center accessibilityRole="header">
          {fullName(person)}
        </Text>
        {arabic && (
          <Text variant="heading" center>
            {arabic}
          </Text>
        )}
        {dates && <Text tone="inkSoft">{dates}</Text>}
        {!person.is_public && (
          <View style={styles.private}>
            <Icon name="lock" size={18} tone="inkSoft" />
            <Text variant="small" tone="inkSoft">
              {t("private")}
            </Text>
          </View>
        )}
      </View>

      {person.bio?.trim() && (
        <Button
          label={t("readStory")}
          icon="story"
          onPress={() => router.push({ pathname: "/person/[id]/story", params: { id: person.id } })}
        />
      )}

      <View style={styles.tree}>
        <Button
          label={t("seeInTree")}
          icon="tree"
          tone="soft"
          // `at` makes the tree start again even if it already showed this person.
          onPress={() => router.navigate({ pathname: "/tree", params: { id: person.id, at: Date.now() } })}
        />
        <Button
          label={t("link")}
          icon="link"
          tone="soft"
          onPress={() => router.push({ pathname: "/person/[id]/link", params: { id: person.id } })}
        />
      </View>

      {groups?.map(({ title, people, role }) => (
        <View key={title} style={styles.group}>
          <Text variant="heading" accessibilityRole="header">
            {title}
          </Text>
          <View style={styles.faces}>
            {people.map((relative) => (
              <Face key={relative.id} person={relative} role={role(relative)} onPress={() => open(relative)} />
            ))}
          </View>
        </View>
      ))}
      {groups?.length === 0 && (
        <Text tone="inkSoft" center style={styles.group}>
          {t("noRelatives")}
        </Text>
      )}
      {inFamily && (
        <View style={styles.group}>
          <Button
            label={t("addRelative")}
            icon="add"
            tone="soft"
            onPress={() => router.push({ pathname: "/relative", params: { of: person.id } })}
          />
          <Button
            label={t("edit")}
            icon="write"
            tone="soft"
            onPress={() => router.push({ pathname: "/person/[id]/edit", params: { id: person.id } })}
          />
        </View>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  actions: { flexDirection: "row", gap: space.m },
  who: { alignItems: "center", gap: space.xs, paddingBottom: space.xl },
  tree: { marginTop: space.m, gap: space.m },
  private: { flexDirection: "row", alignItems: "center", gap: space.xs },
  group: { marginTop: space.xl, gap: space.m },
  faces: { flexDirection: "row", flexWrap: "wrap", gap: space.l, rowGap: space.xl },
});
