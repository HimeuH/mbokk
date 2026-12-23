import { useRouter } from "expo-router";
import { useState } from "react";
import { FlatList, StyleSheet, View } from "react-native";
import { useTranslations } from "use-intl";
import { PersonRow } from "@/components/person-row";
import { Button, Empty, Field, Header, LoadError, Loading, Screen } from "@/components/ui";
import { matchesName } from "@/lib/names";
import { useFamily } from "@/lib/queries";
import { space } from "@/theme/tokens";

/** Everyone is added as somebody's relative, so first: whose? */
export default function Add() {
  const t = useTranslations("Add");
  const search = useTranslations("Search");
  const router = useRouter();
  const { query, tree, family } = useFamily();
  const [typed, setTyped] = useState("");
  const header = <Header title={t("whose")} />;

  if (!family) {
    return (
      <Screen inTabs header={<Header title={t("title")} />}>
        {query.isError ? (
          <LoadError onRetry={() => void query.refetch()} />
        ) : tree ? (
          <Loading />
        ) : (
          <Empty icon="tree" title={t("noFamily")} />
        )}
      </Screen>
    );
  }
  if (family.ordered.length === 0) {
    return (
      <Screen
        inTabs
        header={<Header title={t("title")} />}
        footer={<Button label={t("first")} icon="add" tone="yes" onPress={() => router.push("/relative")} />}
      >
        <Empty icon="tree" title={t("firstBody")} />
      </Screen>
    );
  }

  return (
    <Screen inTabs list header={header}>
      <View style={styles.search}>
        <Field label={search("name")} value={typed} onChangeText={setTyped} autoCorrect={false} />
      </View>
      <FlatList
        data={typed.trim() ? family.ordered.filter((person) => matchesName(person, typed)) : family.ordered}
        keyExtractor={(person) => String(person.id)}
        keyboardShouldPersistTaps="handled"
        renderItem={({ item }) => (
          <PersonRow
            person={item}
            parents={family.relatives(item.id).parents}
            onPress={() => router.push({ pathname: "/relative", params: { of: item.id } })}
          />
        )}
        contentContainerStyle={styles.list}
        ListEmptyComponent={<Empty icon="search" title={search("nobody")} />}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  search: { paddingHorizontal: space.l, paddingBottom: space.s },
  list: { flexGrow: 1, paddingHorizontal: space.l, paddingBottom: space.xl },
});
