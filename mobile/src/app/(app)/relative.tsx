import { useMutation } from "@tanstack/react-query";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useCallback, useState } from "react";
import { StyleSheet, View } from "react-native";
import { useTranslations } from "use-intl";
import { Choice } from "@/components/choice";
import { Face } from "@/components/face";
import { NameFields } from "@/components/name-fields";
import { PersonRow } from "@/components/person-row";
import { PhotoStep } from "@/components/photo-step";
import { Avatar, Button, Dots, Empty, Header, IconDisc, LoadError, Loading, Notice, Screen, Text } from "@/components/ui";
import { api, errorText } from "@/lib/api";
import type { Family } from "@/lib/family";
import { nameFields, sameName } from "@/lib/names";
import { fullName } from "@/lib/person";
import { useFamily } from "@/lib/queries";
import type { EditProposal, FamilyTree, Person, Relation } from "@/lib/types";
import { useBackStep } from "@/lib/use-back-step";
import { isProposal, personBody, useRefresh } from "@/lib/write";
import { space } from "@/theme/tokens";

type Kin = "father" | "mother" | "husband" | "wife" | "son" | "daughter" | "man" | "woman";

const KIN: Record<Kin, { gender: Person["gender"]; relation: Relation | null }> = {
  father: { gender: "male", relation: "parent" },
  mother: { gender: "female", relation: "parent" },
  husband: { gender: "male", relation: "spouse" },
  wife: { gender: "female", relation: "spouse" },
  son: { gender: "male", relation: "child" },
  daughter: { gender: "female", relation: "child" },
  // The first person of a register is nobody's relative yet.
  man: { gender: "male", relation: null },
  woman: { gender: "female", relation: null },
};

type Step = "who" | "otherParent" | "photo" | "name" | "same" | "check";

export default function AddRelative() {
  const { of } = useLocalSearchParams<{ of?: string }>();
  const t = useTranslations("Add");
  const { query, tree, family } = useFamily();
  const [round, setRound] = useState(0);

  if (!family || !tree) {
    return (
      <Screen header={<Header back />}>
        {query.isError ? <LoadError onRetry={() => void query.refetch()} /> : <Loading />}
      </Screen>
    );
  }
  const person = of ? family.byId.get(Number(of)) : undefined;
  if (of && !person) {
    return (
      <Screen header={<Header back />}>
        <Empty icon="lock" title={t("notHere")} />
      </Screen>
    );
  }
  return <Steps key={round} tree={tree} family={family} of={person} onAgain={() => setRound(round + 1)} />;
}

function Steps({ tree, family, of, onAgain }: { tree: FamilyTree; family: Family; of?: Person; onAgain: () => void }) {
  const t = useTranslations("Add");
  const common = useTranslations("Common");
  const errors = useTranslations("Errors");
  const router = useRouter();
  const refresh = useRefresh();

  const [step, setStep] = useState(0);
  const [kin, setKin] = useState<Kin | null>(null);
  const [otherParent, setOtherParent] = useState<Person | null>(null);
  const [photo, setPhoto] = useState<string | null>(null);
  const [name, setName] = useState({ first: "", last: "" });
  const [isPublic, setIsPublic] = useState(true);

  const { gender, relation } = kin ? KIN[kin] : KIN.man;
  const around = of ? family.relatives(of.id) : { parents: [], spouses: [], children: [] };
  const hasName = !!name.first.trim() && !!name.last.trim();
  const linked = new Set([of, ...around.parents, ...around.spouses, ...around.children].flatMap((p) => (p ? [p.id] : [])));
  const twins = hasName ? sameName(family, name.first, name.last, gender, linked) : [];

  const steps: Step[] = [
    "who",
    // Asked even with one wife: the app never decides who the mother is.
    ...(relation === "child" && around.spouses.length > 0 ? (["otherParent"] as const) : []),
    "photo",
    "name",
    ...(twins.length > 0 ? (["same"] as const) : []),
    "check",
  ];
  const at = steps[step] ?? "check";
  const next = () => setStep(step + 1);
  const back = useCallback(() => setStep((current) => current - 1), []);

  const add = useMutation({
    mutationFn: async () =>
      api<Person | EditProposal>(`/trees/${tree.slug}/people`, {
        method: "POST",
        body: await personBody(
          {
            ...nameFields(name.first, name.last),
            gender,
            is_public: isPublic,
            ...(of && relation ? { relative_id: of.id, relation } : {}),
            ...(otherParent ? { other_parent_id: otherParent.id } : {}),
          },
          photo,
        ),
      }),
    onSuccess: refresh,
  });

  /** They are already in the register: only the link is missing. */
  const link = useMutation({
    mutationFn: async (person: Person) => {
      if (!of) return person;
      const parentIds = new Set(family.relatives(person.id).parents.map((p) => p.id));
      const links =
        relation === "parent"
          ? [[person, of, "parent_of"] as const]
          : relation === "spouse"
            ? [[of, person, "spouse_of"] as const]
            : [of, otherParent].flatMap((p) => (p && !parentIds.has(p.id) ? [[p, person, "parent_of"] as const] : []));
      let result: unknown = person;
      for (const [from, to, type] of links) {
        result = await api(`/people/${from.id}/relationships`, { method: "POST", body: { related_person_id: to.id, type } });
      }
      return isProposal(result) ? result : person;
    },
    // Also after a failure: one of two links may have been saved.
    onSettled: refresh,
  });

  const saved = add.data ?? link.data;
  const saving = add.isPending || link.isPending;
  useBackStep(step > 0 && !saved, back);

  if (saved) {
    const waiting = isProposal(saved);
    return (
      <Screen
        footer={
          <>
            {!waiting && (
              <Button
                label={t("see")}
                icon="me"
                onPress={() => router.replace({ pathname: "/person/[id]", params: { id: saved.id } })}
              />
            )}
            <Button label={t("another")} icon="add" tone="soft" onPress={onAgain} />
            <Button label={t("done")} icon="yes" tone="soft" onPress={() => (router.canGoBack() ? router.back() : router.replace("/"))} />
          </>
        }
      >
        <View style={styles.saved}>
          <IconDisc name={waiting ? "help" : "yes"} size={96} tone={waiting ? "brandTint" : "yes"} ink={waiting ? "brand" : "onYes"} />
          <Text variant="title" center accessibilityLiveRegion="polite">
            {waiting ? t("sent") : t("added")}
          </Text>
          <Text tone="inkSoft" center>
            {waiting ? t("sentBody") : `${name.first} ${name.last}`}
          </Text>
        </View>
      </Screen>
    );
  }

  const titles: Record<Step, string> = {
    who: t("who"),
    otherParent: of?.gender === "female" ? t("whichFather") : t("whichMother"),
    photo: t("photo"),
    name: t("name"),
    same: t("same"),
    check: t("check"),
  };
  const error = add.error ?? link.error;

  const footers: Partial<Record<Step, React.ReactNode>> = {
    otherParent: (
      <Button
        label={t("unknown")}
        icon="next"
        tone="soft"
        onPress={() => {
          setOtherParent(null);
          next();
        }}
      />
    ),
    photo: <Button label={photo ? common("next") : t("noPhoto")} icon={photo ? "yes" : "next"} tone={photo ? "yes" : "soft"} onPress={next} />,
    name: <Button label={common("next")} icon="yes" tone="yes" disabled={!hasName} onPress={next} />,
    same: <Button label={t("someoneElse")} icon="add" tone="soft" disabled={saving} onPress={next} />,
    check: <Button label={t("add")} icon="yes" tone="yes" busy={saving} onPress={() => add.mutate()} />,
  };

  return (
    <Screen
      key={at}
      header={
        <Header
          back
          onBack={step > 0 ? back : undefined}
          action={<Dots total={steps.length} filled={step + 1} label={common("step", { step: step + 1, total: steps.length })} />}
        />
      }
      footer={footers[at]}
    >
      <Text variant="title" accessibilityRole="header" style={styles.title}>
        {titles[at]}
      </Text>
      {error && at !== "name" && (
        <View style={styles.title}>
          <Notice tone="no">{errorText(error, errors)}</Notice>
        </View>
      )}

      {at === "who" && (
        <Who
          of={of}
          parents={around.parents}
          onChoose={(choice) => {
            setKin(choice);
            setOtherParent(null);
            // Senegalese children carry their father's name. It stays editable.
            const father = KIN[choice].relation === "child" && of?.gender === "male" ? of.last_name : "";
            setName((typed) => (typed.first ? typed : { first: "", last: father }));
            next();
          }}
        />
      )}
      {at === "otherParent" && (
        <View style={styles.faces}>
          {around.spouses.map((spouse) => (
            <Face
              key={spouse.id}
              person={spouse}
              size={96}
              ring={otherParent?.id === spouse.id}
              onPress={() => {
                setOtherParent(spouse);
                next();
              }}
            />
          ))}
        </View>
      )}
      {at === "photo" && <PhotoStep gender={gender} photo={photo} onPhoto={setPhoto} />}
      {at === "name" && <NameFields value={name} onChange={setName} onDone={() => hasName && next()} />}
      {at === "same" && (
        <>
          <Text tone="inkSoft">{t("sameBody")}</Text>
          {twins.map((twin) => (
            <PersonRow
              key={twin.id}
              person={twin}
              parents={family.relatives(twin.id).parents}
              onPress={() => !saving && link.mutate(twin)}
            />
          ))}
        </>
      )}
      {at === "check" && kin && (
        <>
          <View style={styles.check}>
            <Avatar person={{ id: 0, gender, photo_url: photo }} size={132} />
            <Text variant="heading" center>
              {`${name.first.trim()} ${name.last.trim()}`}
            </Text>
            {of && (
              <Text tone="inkSoft" center>
                {t("kinOf", {
                  kin,
                  names: [of, otherParent].flatMap((p) => (p ? [fullName(p)] : [])).join(" · "),
                })}
              </Text>
            )}
          </View>
          <Text variant="label">{t("visible")}</Text>
          <Choice icon="home" title={t("everyone")} selected={isPublic} onPress={() => setIsPublic(true)} />
          <Choice icon="lock" title={t("familyOnly")} selected={!isPublic} onPress={() => setIsPublic(false)} />
        </>
      )}
    </Screen>
  );
}

function Who({ of, parents, onChoose }: { of?: Person; parents: Person[]; onChoose: (kin: Kin) => void }) {
  const t = useTranslations("Kin");
  const has = (gender: Person["gender"]) => parents.some((parent) => parent.gender === gender);
  const choices: Kin[] = of
    ? [
        ...(has("male") ? [] : (["father"] as const)),
        ...(has("female") ? [] : (["mother"] as const)),
        of.gender === "female" ? "husband" : "wife",
        "son",
        "daughter",
      ]
    : ["man", "woman"];
  return (
    <>
      {of && (
        <View style={styles.of}>
          <Avatar person={of} size={48} />
          <Text variant="heading" tone="inkSoft" style={styles.ofName}>
            {fullName(of)}
          </Text>
        </View>
      )}
      <View style={styles.faces}>
        {choices.map((kin, i) => (
          <Face
            key={kin}
            size={104}
            label={t(kin)}
            person={{ id: i, gender: KIN[kin].gender, photo_url: null }}
            onPress={() => onChoose(kin)}
          />
        ))}
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  title: { marginBottom: space.l },
  of: { flexDirection: "row", alignItems: "center", gap: space.m, marginBottom: space.xl },
  ofName: { flex: 1 },
  faces: { flexDirection: "row", flexWrap: "wrap", justifyContent: "center", gap: space.xl },
  check: { alignItems: "center", gap: space.s, marginBottom: space.xl },
  saved: { flex: 1, alignItems: "center", justifyContent: "center", gap: space.m },
});
