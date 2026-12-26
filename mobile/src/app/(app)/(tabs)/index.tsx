import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "expo-router";
import { useState } from "react";
import { FlatList, Pressable, StyleSheet, View } from "react-native";
import { useTranslations } from "use-intl";
import { PersonRow } from "@/components/person-row";
import {
  Button,
  Empty,
  Field,
  Header,
  Icon,
  IconButton,
  IconDisc,
  LoadError,
  Loading,
  Notice,
  Row,
  Screen,
  Text,
} from "@/components/ui";
import { api, errorText } from "@/lib/api";
import { useCurrentFamily } from "@/lib/current-family";
import { useFamily } from "@/lib/queries";
import { treesQuery } from "@/lib/query-options";
import { useSession } from "@/lib/session";
import { space, touch } from "@/theme/tokens";

export default function Home() {
  const t = useTranslations("Home");
  const search = useTranslations("Search");
  const router = useRouter();
  const { signOut } = useSession();
  const { trees, choose } = useCurrentFamily();
  const { query, tree, family } = useFamily();
  const [choosing, setChoosing] = useState(false);
  const leave = <IconButton icon="leave" label={t("leave")} onPress={() => void signOut()} />;

  if (trees.isPending) return <Screen inTabs>{<Loading />}</Screen>;
  if (trees.isError)
    return (
      <Screen inTabs header={<Header title={t("title")} action={leave} />}>
        <LoadError onRetry={() => void trees.refetch()} />
      </Screen>
    );
  if (!tree)
    return (
      <Screen inTabs header={<Header title={t("title")} action={leave} />}>
        <CreateFamily />
      </Screen>
    );

  if (choosing) {
    return (
      <Screen inTabs header={<Header back onBack={() => setChoosing(false)} title={t("choose")} />}>
        {trees.data.map((option) => (
          <Row
            key={option.id}
            lead={<IconDisc name="tree" />}
            title={option.name}
            selected={option.id === tree.id}
            trailing={option.id === tree.id ? <IconDisc name="yes" size={36} tone="yes" ink="onYes" /> : null}
            onPress={() => {
              choose(option.slug);
              setChoosing(false);
            }}
          />
        ))}
      </Screen>
    );
  }

  const actions = (
    <View style={styles.actions}>
      <IconButton icon="search" label={search("title")} onPress={() => router.push("/search")} />
      {leave}
    </View>
  );
  return (
    <Screen inTabs list header={<Header title={t("title")} action={actions} />}>
      {trees.data.length > 1 ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t("change", { name: tree.name })}
          onPress={() => setChoosing(true)}
          style={styles.family}
        >
          <Text variant="label" tone="brand" style={styles.familyName}>
            {tree.name}
          </Text>
          <Icon name="open" tone="brand" />
        </Pressable>
      ) : (
        <View style={styles.family}>
          <Text variant="label" tone="inkSoft">
            {tree.name}
          </Text>
        </View>
      )}
      {query.isPending ? (
        <Loading />
      ) : !family ? (
        <LoadError onRetry={() => void query.refetch()} />
      ) : (
        <FlatList
          data={family.ordered}
          keyExtractor={(person) => String(person.id)}
          renderItem={({ item }) => (
            <PersonRow
              person={item}
              parents={family.relatives(item.id).parents}
              onPress={() => router.push({ pathname: "/person/[id]", params: { id: item.id } })}
            />
          )}
          contentContainerStyle={styles.list}
          ListEmptyComponent={<Empty icon="me" title={t("nobody")} />}
          refreshing={query.isRefetching}
          onRefresh={() => void query.refetch()}
          initialNumToRender={12}
        />
      )}
    </Screen>
  );
}

function CreateFamily() {
  const t = useTranslations("Home");
  const form = useTranslations("NewFamily");
  const errors = useTranslations("Errors");
  const queryClient = useQueryClient();
  const [name, setName] = useState("");
  const create = useMutation({
    mutationFn: () => api("/trees", { method: "POST", body: { name: name.trim() } }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: treesQuery.queryKey }),
  });
  return (
    <View style={styles.create}>
      <Empty icon="tree" title={t("empty")} />
      <Field
        label={form("familyName")}
        placeholder={form("familyPlaceholder")}
        value={name}
        onChangeText={setName}
        maxLength={255}
        autoCorrect={false}
      />
      {create.isError && <Notice tone="no">{errorText(create.error, errors)}</Notice>}
      <Button
        label={t("create")}
        icon="add"
        tone="yes"
        disabled={!name.trim()}
        busy={create.isPending}
        onPress={() => create.mutate()}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  actions: { flexDirection: "row", gap: space.s },
  family: {
    flexDirection: "row",
    alignItems: "center",
    gap: space.xs,
    minHeight: touch.min,
    paddingHorizontal: space.l,
  },
  familyName: { flexShrink: 1 },
  list: { flexGrow: 1, paddingHorizontal: space.l, paddingBottom: space.xl },
  create: { gap: space.l },
});
