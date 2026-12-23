import { useQuery } from "@tanstack/react-query";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useCallback, useState } from "react";
import { StyleSheet, View } from "react-native";
import { useTranslations } from "use-intl";
import { PersonSearch } from "@/components/person-search";
import { Avatar, Button, Empty, Header, LoadError, Loading, Row, Screen, Text } from "@/components/ui";
import { api } from "@/lib/api";
import { stepWord, type PathStep } from "@/lib/kinship";
import { fullName } from "@/lib/person";
import { usePerson } from "@/lib/queries";
import type { Person } from "@/lib/types";
import { useBackStep } from "@/lib/use-back-step";
import { color, space } from "@/theme/tokens";

/** How two people are related, as a chain of faces from one to the other. */
export default function Link() {
  const id = Number(useLocalSearchParams<{ id: string }>().id);
  const t = useTranslations("Link");
  const router = useRouter();
  const { person, isError, retry } = usePerson(id);
  const [other, setOther] = useState<Person | null>(null);
  const reset = useCallback(() => setOther(null), []);
  useBackStep(other !== null, reset);

  const link = useQuery({
    queryKey: ["relationships", "path", id, other?.id],
    queryFn: ({ signal }) => api<{ path: PathStep[] | null }>(`/people/${id}/relationship/${other?.id}`, { signal }),
    enabled: other !== null,
  });

  if (!person) {
    return <Screen header={<Header back />}>{isError ? <LoadError onRetry={retry} /> : <Loading />}</Screen>;
  }
  if (!other) {
    return (
      <Screen list header={<Header back title={t("with")} />}>
        <View style={styles.from}>
          <Avatar person={person} size={48} />
          <Text variant="heading" tone="inkSoft" style={styles.name}>
            {fullName(person)}
          </Text>
        </View>
        <PersonSearch except={id} onChoose={setOther} />
      </Screen>
    );
  }

  const open = (next: Person) => router.push({ pathname: "/person/[id]", params: { id: next.id } });
  return (
    <Screen
      header={<Header back onBack={reset} title={t("title")} />}
      footer={<Button label={t("another")} icon="search" tone="soft" onPress={reset} />}
    >
      {link.isPending ? (
        <Loading />
      ) : link.isError ? (
        <LoadError onRetry={() => void link.refetch()} />
      ) : !link.data.path?.length ? (
        <Empty icon="link" title={t("none")} />
      ) : (
        <>
          <Row lead={<Avatar person={person} size={72} ring />} title={fullName(person)} onPress={() => open(person)} />
          {link.data.path.map((step, i, path) => (
            <View key={i}>
              <View style={styles.line} />
              <Row
                lead={<Avatar person={step.to} size={72} ring={i === path.length - 1} />}
                title={fullName(step.to)}
                subtitle={t(stepWord(step))}
                onPress={() => open(step.to)}
              />
            </View>
          ))}
        </>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  from: { flexDirection: "row", alignItems: "center", gap: space.m, paddingHorizontal: space.l, paddingBottom: space.m },
  name: { flex: 1 },
  // Under the middle of a 72 px face.
  line: { width: 4, height: 24, marginStart: 34, backgroundColor: color.lineStrong },
});
