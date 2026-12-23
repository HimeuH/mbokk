import { useMutation } from "@tanstack/react-query";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useCallback, useState } from "react";
import { StyleSheet, View } from "react-native";
import { useTranslations } from "use-intl";
import { Choice } from "@/components/choice";
import { NameFields } from "@/components/name-fields";
import { PhotoStep } from "@/components/photo-step";
import { Avatar, Button, Empty, Field, Header, Icon, IconDisc, LoadError, Loading, Notice, Row, Screen, Text } from "@/components/ui";
import type { IconName } from "@/components/ui";
import { api, errorText } from "@/lib/api";
import { nameFields } from "@/lib/names";
import { fullName, lifeDates } from "@/lib/person";
import { useFamily } from "@/lib/queries";
import type { EditProposal, FamilyTree, Person } from "@/lib/types";
import { useBackStep } from "@/lib/use-back-step";
import { isProposal, personBody, useRefresh, type Fields } from "@/lib/write";
import { isYear, toDate, toYear } from "@/lib/year";
import { space } from "@/theme/tokens";

const PARTS = ["photo", "story", "name", "arabic", "dates", "visible", "remove"] as const;
type Part = (typeof PARTS)[number];

const ICONS: Record<Part, IconName> = {
  photo: "camera",
  story: "story",
  name: "me",
  arabic: "write",
  dates: "calendar",
  visible: "lock",
  remove: "no",
};

export default function Edit() {
  const id = Number(useLocalSearchParams<{ id: string }>().id);
  const t = useTranslations("Add");
  const { query, tree, family } = useFamily();
  const person = family?.byId.get(id);
  if (!person || !tree) {
    return (
      <Screen header={<Header back />}>
        {family ? <Empty icon="lock" title={t("notHere")} /> : query.isError ? <LoadError onRetry={() => void query.refetch()} /> : <Loading />}
      </Screen>
    );
  }
  return <Menu person={person} tree={tree} />;
}

/** One line per thing that can be changed; each opens on its own. */
function Menu({ person, tree }: { person: Person; tree: FamilyTree }) {
  const t = useTranslations("Edit");
  const words = useTranslations("Person");
  const add = useTranslations("Add");
  const [part, setPart] = useState<Part | null>(null);
  const [notice, setNotice] = useState<"saved" | "sent" | null>(null);
  const close = useCallback(() => setPart(null), []);
  useBackStep(part !== null, close);

  if (part) {
    return (
      <Change
        key={part}
        part={part}
        person={person}
        tree={tree}
        onBack={close}
        onSaved={(result) => {
          setNotice(isProposal(result) ? "sent" : "saved");
          close();
        }}
      />
    );
  }

  const now: Record<Part, string | null> = {
    photo: null,
    story: person.bio?.trim().slice(0, 60) || null,
    name: `${person.first_name} ${person.last_name}`,
    arabic: person.name_ar,
    dates: lifeDates(person, words),
    visible: person.is_public ? add("everyone") : add("familyOnly"),
    remove: null,
  };
  return (
    <Screen header={<Header back title={t("title")} />}>
      <View style={styles.who}>
        <Avatar person={person} size={56} />
        <Text variant="heading" style={styles.grow}>
          {fullName(person)}
        </Text>
      </View>
      {notice && <Notice tone="yes">{t(notice)}</Notice>}
      {PARTS.map((option) => (
        <Row
          key={option}
          lead={
            <IconDisc
              name={ICONS[option]}
              tone={option === "remove" ? "noTint" : undefined}
              ink={option === "remove" ? "no" : undefined}
            />
          }
          title={t(option)}
          subtitle={now[option]}
          trailing={<Icon name="next" tone="inkSoft" />}
          onPress={() => {
            setNotice(null);
            setPart(option);
          }}
        />
      ))}
    </Screen>
  );
}

function Change({
  part,
  person,
  tree,
  onBack,
  onSaved,
}: {
  part: Part;
  person: Person;
  tree: FamilyTree;
  onBack: () => void;
  onSaved: (result: unknown) => void;
}) {
  const t = useTranslations("Edit");
  const add = useTranslations("Add");
  const errors = useTranslations("Errors");
  const router = useRouter();
  const refresh = useRefresh();
  const path = `/trees/${tree.slug}/people/${person.id}`;

  const [photo, setPhoto] = useState<string | null>(null);
  const [text, setText] = useState((part === "arabic" ? person.name_ar : person.bio) ?? "");
  const [name, setName] = useState({ first: person.first_name, last: person.last_name });
  const [birth, setBirth] = useState(toYear(person.birth_date));
  const [death, setDeath] = useState(toYear(person.death_date));

  const save = useMutation({
    mutationFn: async (fields: Fields) =>
      photo
        ? // A form can't be sent with PUT; the server reads `_method`.
          api<Person | EditProposal>(path, { method: "POST", body: await personBody({ ...fields, _method: "PUT" }, photo) })
        : api<Person | EditProposal>(path, { method: "PUT", body: fields }),
    onSuccess: async (result) => {
      await refresh();
      onSaved(result);
    },
  });
  const remove = useMutation({
    mutationFn: () => api<EditProposal | null>(path, { method: "DELETE" }),
    onSuccess: async (result) => {
      if (isProposal(result)) return onSaved(result);
      // Their pages are gone, so leave them before reading everything again.
      router.dismissTo("/");
      await refresh();
    },
  });

  const saveName = () => save.mutate(nameFields(name.first, name.last));
  const ready: Record<Part, boolean> = {
    photo: !!photo,
    story: true,
    name: !!name.first.trim() && !!name.last.trim(),
    arabic: true,
    dates: isYear(birth) && isYear(death) && (!birth || !death || birth <= death),
    visible: true,
    remove: true,
  };
  const submit: Partial<Record<Part, () => void>> = {
    photo: () => save.mutate({}),
    story: () => save.mutate({ bio: text.trim() || null }),
    name: saveName,
    arabic: () => save.mutate({ name_ar: text.trim() || null }),
    dates: () =>
      save.mutate({ birth_date: toDate(birth, person.birth_date), death_date: toDate(death, person.death_date) }),
  };
  const error = save.error ?? remove.error;
  const onSubmit = submit[part];

  return (
    <Screen
      header={<Header back onBack={onBack} title={t(part)} />}
      footer={
        part === "remove" ? (
          <>
            <Button label={t("keep")} icon="back" tone="soft" onPress={onBack} />
            <Button label={t("removeYes")} icon="no" tone="no" busy={remove.isPending} onPress={() => remove.mutate()} />
          </>
        ) : (
          onSubmit && (
            <Button label={t("save")} icon="yes" tone="yes" disabled={!ready[part]} busy={save.isPending} onPress={onSubmit} />
          )
        )
      }
    >
      {error && <Notice tone="no">{errorText(error, errors)}</Notice>}

      {part === "photo" && (
        <PhotoStep id={person.id} gender={person.gender} photo={photo ?? person.photo_url} onPhoto={setPhoto} />
      )}
      {part === "story" && (
        <Field label={t("storyHint")} value={text} onChangeText={setText} multiline style={styles.story} autoFocus scrollEnabled={false} />
      )}
      {part === "name" && <NameFields value={name} onChange={setName} onDone={() => ready.name && !save.isPending && saveName()} />}
      {part === "arabic" && (
        <Field label={t("arabicHint")} value={text} onChangeText={setText} maxLength={255} autoCorrect={false} autoFocus />
      )}
      {part === "dates" && (
        <View style={styles.years}>
          <Field label={t("birth")} value={birth} onChangeText={setBirth} keyboardType="number-pad" maxLength={4} />
          <Field label={t("death")} value={death} onChangeText={setDeath} keyboardType="number-pad" maxLength={4} />
          <Text tone="inkSoft">{t("yearHint")}</Text>
        </View>
      )}
      {part === "visible" && (
        <>
          <Choice icon="home" title={add("everyone")} selected={person.is_public} onPress={() => !save.isPending && save.mutate({ is_public: true })} />
          <Choice icon="lock" title={add("familyOnly")} selected={!person.is_public} onPress={() => !save.isPending && save.mutate({ is_public: false })} />
        </>
      )}
      {part === "remove" && (
        <View style={styles.remove}>
          <Avatar person={person} size={132} />
          <Text variant="heading" center>
            {fullName(person)}
          </Text>
          <Text center>{t("removeBody")}</Text>
        </View>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  who: { flexDirection: "row", alignItems: "center", gap: space.m, marginBottom: space.m },
  grow: { flex: 1 },
  story: { minHeight: 320 },
  years: { gap: space.l },
  remove: { alignItems: "center", gap: space.m, paddingTop: space.xl },
});
