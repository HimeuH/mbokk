import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { FlatList, StyleSheet, View } from "react-native";
import { useTranslations } from "use-intl";
import { Empty, Field, Notice, Text } from "@/components/ui";
import { api, errorText } from "@/lib/api";
import { matchesName } from "@/lib/names";
import { useFamily } from "@/lib/queries";
import type { Person } from "@/lib/types";
import { useDebounced } from "@/lib/use-debounced";
import { space } from "@/theme/tokens";
import { PersonRow } from "./person-row";

/**
 * Finds someone: first in the open family, which works at once, then among the
 * public people of every other family.
 */
export function PersonSearch({ onChoose, except }: { onChoose: (person: Person) => void; except?: number }) {
  const t = useTranslations("Search");
  const errors = useTranslations("Errors");
  const { family } = useFamily();
  const [typed, setTyped] = useState("");
  const asked = useDebounced(typed.trim());

  const elsewhere = useQuery({
    queryKey: ["search", asked],
    queryFn: ({ signal }) => api<Person[]>(`/people/search?q=${encodeURIComponent(asked)}`, { signal }),
    enabled: asked.length >= 2,
  });

  const here = (family?.ordered ?? []).filter((person) => person.id !== except && (!typed.trim() || matchesName(person, typed)));
  const others =
    typed.trim() === asked && elsewhere.data
      ? elsewhere.data.filter((person) => person.id !== except && !family?.byId.has(person.id))
      : [];
  const searching = typed.trim().length >= 2 && (typed.trim() !== asked || elsewhere.isPending);

  return (
    <View style={styles.fill}>
      <View style={styles.field}>
        <Field label={t("name")} value={typed} onChangeText={setTyped} autoCorrect={false} autoFocus returnKeyType="search" />
      </View>
      <FlatList
        data={[...here, ...others]}
        keyExtractor={(person) => String(person.id)}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={styles.list}
        renderItem={({ item, index }) => (
          <>
            {index === here.length && (
              <Text variant="heading" accessibilityRole="header" style={styles.section}>
                {t("elsewhere")}
              </Text>
            )}
            <PersonRow
              person={item}
              parents={family?.relatives(item.id).parents}
              subtitle={index >= here.length ? item.family_tree?.name : undefined}
              onPress={() => onChoose(item)}
            />
          </>
        )}
        ListEmptyComponent={
          searching ? <Empty icon="search" title={t("searching")} /> : elsewhere.isError ? undefined : <Empty icon="search" title={t("nobody")} />
        }
        ListFooterComponent={
          elsewhere.isError && asked.length >= 2 ? <Notice tone="no">{errorText(elsewhere.error, errors)}</Notice> : undefined
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  field: { paddingHorizontal: space.l, paddingBottom: space.s },
  list: { flexGrow: 1, paddingHorizontal: space.l, paddingBottom: space.xl },
  section: { marginTop: space.xl, marginBottom: space.s },
});
