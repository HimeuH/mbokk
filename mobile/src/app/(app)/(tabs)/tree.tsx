import { useFocusEffect, useLocalSearchParams, useRouter } from "expo-router";
import { useCallback, useState } from "react";
import { BackHandler, StyleSheet, View } from "react-native";
import { useTranslations } from "use-intl";
import { Face } from "@/components/face";
import { TreeLines } from "@/components/tree-lines";
import { Avatar, Button, Empty, Header, LoadError, Loading, Screen, Text } from "@/components/ui";
import { fullName, lifeDates } from "@/lib/person";
import { useFamily, usePerson } from "@/lib/queries";
import type { Person } from "@/lib/types";
import { color, radius, space } from "@/theme/tokens";

/** Faces per row, so names stay readable on a small phone. */
const PER_ROW = 3;

/**
 * The tree, one person at a time: parents above, children below. Tapping a face
 * moves it to the middle, so it fits any phone however big the family is.
 */
export default function Tree() {
  const { id, at } = useLocalSearchParams<{ id?: string; at?: string }>();
  const { query, tree, family } = useFamily();
  const t = useTranslations("Tree");
  const start = Number(id) || family?.ordered[0]?.id;

  if (!start) {
    return (
      <Screen inTabs header={<Header title={t("title")} />}>
        {query.isError ? (
          <LoadError onRetry={() => void query.refetch()} />
        ) : query.isPending && tree ? (
          <Loading />
        ) : (
          <Empty icon="tree" title={t("empty")} />
        )}
      </Screen>
    );
  }
  // Starts again when sent here for someone, or when the family changes.
  return <Walk key={`${tree?.slug}-${start}-${at}`} start={start} />;
}

function Walk({ start }: { start: number }) {
  const t = useTranslations("Tree");
  const words = useTranslations("Person");
  const router = useRouter();
  const [trail, setTrail] = useState([start]);
  const middle = trail[trail.length - 1] ?? start;
  const { person, relatives, isError, retry } = usePerson(middle);

  const canGoBack = trail.length > 1;
  const back = useCallback(() => setTrail((steps) => steps.slice(0, -1)), []);
  const go = (next: Person) => setTrail((steps) => [...steps, next.id]);

  // The phone's own back button walks back through the tree first.
  useFocusEffect(
    useCallback(() => {
      const listener = BackHandler.addEventListener("hardwareBackPress", () => {
        if (canGoBack) back();
        return canGoBack;
      });
      return () => listener.remove();
    }, [canGoBack, back]),
  );

  const header = <Header title={t("title")} back={canGoBack} onBack={back} />;
  if (!person || !relatives) {
    return (
      <Screen inTabs header={header}>
        {isError ? <LoadError onRetry={retry} /> : <Loading />}
      </Screen>
    );
  }

  const { parents, spouses, children } = relatives;
  const rows = Array.from({ length: Math.ceil(children.length / PER_ROW) }, (_, i) =>
    children.slice(i * PER_ROW, (i + 1) * PER_ROW),
  );
  const dates = lifeDates(person, words);

  return (
    <Screen
      key={middle}
      inTabs
      header={header}
      footer={
        <Button
          label={t("open")}
          icon="me"
          onPress={() => router.push({ pathname: "/person/[id]", params: { id: person.id } })}
        />
      }
    >
      {parents.length > 0 && (
        <>
          <View style={styles.row}>
            {parents.map((parent) => (
              <View key={parent.id} style={styles.cell}>
                <Face
                  person={parent}
                  role={parent.gender === "female" ? words("mother") : words("father")}
                  onPress={() => go(parent)}
                />
              </View>
            ))}
          </View>
          <TreeLines count={parents.length} to="below" />
        </>
      )}

      <View style={styles.middle}>
        <Avatar person={person} size={112} ring />
        <Text variant="heading" center accessibilityRole="header">
          {fullName(person)}
        </Text>
        {dates && (
          <Text variant="small" tone="inkSoft">
            {dates}
          </Text>
        )}
        {spouses.length > 0 && (
          <View style={styles.spouses}>
            {spouses.map((spouse) => (
              <Face
                key={spouse.id}
                person={spouse}
                role={spouse.gender === "female" ? words("wife") : words("husband")}
                size={56}
                onPress={() => go(spouse)}
              />
            ))}
          </View>
        )}
      </View>

      {rows[0] && <TreeLines count={rows[0].length} to="above" />}
      {rows.map((row, i) => (
        <View key={i} style={[styles.row, i > 0 && styles.nextRow]}>
          {row.map((child) => (
            <View key={child.id} style={styles.cell}>
              <Face person={child} onPress={() => go(child)} />
            </View>
          ))}
          {/* Keeps a short last row in line with the ones above. */}
          {i > 0 && row.length < PER_ROW && <View style={{ flex: PER_ROW - row.length }} />}
        </View>
      ))}
    </Screen>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "flex-start" },
  nextRow: { marginTop: space.l },
  cell: { flex: 1, alignItems: "center" },
  middle: {
    alignItems: "center",
    gap: space.xs,
    backgroundColor: color.surface,
    borderRadius: radius.l,
    padding: space.l,
  },
  spouses: { flexDirection: "row", flexWrap: "wrap", justifyContent: "center", gap: space.m, marginTop: space.m },
});
