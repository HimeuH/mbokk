import { StyleSheet, View } from "react-native";
import { useTranslations } from "use-intl";
import { Avatar, Button, IconDisc, Text } from "@/components/ui";
import type { Family } from "@/lib/family";
import { fullName } from "@/lib/person";
import { readablePhone } from "@/lib/phone";
import type { Edge, EditProposal, Person } from "@/lib/types";
import { toYear } from "@/lib/year";
import { color, radius, space } from "@/theme/tokens";

interface ProposalCardProps {
  proposal: EditProposal;
  family: Family;
  edges: Edge[];
  onAnswer: (yes: boolean) => void;
}

/** One request, with everything it would change, and a yes and a no. */
export function ProposalCard({ proposal, family, edges, onAnswer }: ProposalCardProps) {
  const t = useTranslations("Review");
  const common = useTranslations("Common");
  const kin = useTranslations("Add");
  const { action, target_type: about, fields, relative, proposer } = proposal;
  const named = (id: unknown) => {
    const person = family.byId.get(Number(id));
    return person ? fullName(person) : t("someone");
  };

  const target = about === "person" && proposal.target_id ? family.byId.get(proposal.target_id) : undefined;
  const gender: Person["gender"] = fields?.gender === "female" ? "female" : fields?.gender === "male" ? "male" : (target?.gender ?? "male");
  const edge = about === "relationship" ? (action === "delete" ? edges.find(({ id }) => id === proposal.target_id) : fields) : null;

  const title =
    about === "relationship"
      ? edge
        ? t(edge.type === "spouse_of" ? "spouses" : "parentOf", { a: named(edge.person_id), b: named(edge.related_person_id) })
        : t("unknownLink")
      : action === "create"
        ? `${fields?.first_name} ${fields?.last_name}`
        : target
          ? fullName(target)
          : t("someone");

  const relation =
    relative &&
    kin("kinOf", {
      kin: { parent: ["father", "mother"], spouse: ["husband", "wife"], child: ["son", "daughter"] }[relative.relation][
        gender === "female" ? 1 : 0
      ]!,
      names: [relative.relative_id, relative.other_parent_id].filter(Boolean).map(named).join(" · "),
    });

  return (
    <View style={styles.card}>
      <View style={styles.top}>
        {about === "person" ? (
          <Avatar
            size={72}
            person={{ id: target?.id ?? 0, gender, photo_url: proposal.photo_url ?? target?.photo_url ?? null }}
          />
        ) : (
          <IconDisc name="link" size={72} />
        )}
        <View style={styles.text}>
          <Text variant="label" tone={action === "delete" ? "no" : "brand"}>
            {t(`${about}.${action}`)}
          </Text>
          <Text variant="heading">{title}</Text>
          {relation && <Text>{relation}</Text>}
        </View>
      </View>
      {about === "person" && fields && action !== "delete" && <Changes fields={fields} target={target} />}
      <Text variant="small" tone="inkSoft">
        {t("by", { name: proposer?.name ?? (proposer ? readablePhone(proposer.phone) : t("someone")) })}
      </Text>
      <View style={styles.answers}>
        <View style={styles.answer}>
          <Button label={common("no")} icon="no" tone="no" onPress={() => onAnswer(false)} />
        </View>
        <View style={styles.answer}>
          <Button label={common("yes")} icon="yes" tone="yes" onPress={() => onAnswer(true)} />
        </View>
      </View>
    </View>
  );
}

/** Every new value in full: nobody should accept what they can't see. */
function Changes({ fields, target }: { fields: NonNullable<EditProposal["fields"]>; target?: Person }) {
  const t = useTranslations("Review");
  const edit = useTranslations("Edit");
  const add = useTranslations("Add");
  const isPublic = fields.is_public === true || fields.is_public === 1 || fields.is_public === "1";
  const read = (key: "name_ar" | "bio" | "birth_date" | "death_date") => {
    const value = fields[key];
    const now = value ? String(value) : "";
    const before = target?.[key] ?? "";
    // The website sends every field back, changed or not.
    if (value === undefined || now.slice(0, key.endsWith("date") ? 10 : undefined) === before) return null;
    return !now ? t("erased") : key.endsWith("date") ? toYear(now) : now;
  };
  const name = `${fields.first_name ?? target?.first_name} ${fields.last_name ?? target?.last_name}`;

  const lines = [
    [edit("name"), target && name !== `${target.first_name} ${target.last_name}` ? name : null],
    [edit("arabic"), read("name_ar")],
    [edit("birth"), read("birth_date")],
    [edit("death"), read("death_date")],
    [edit("photo"), fields.photo_path ? t("newPhoto") : null],
    [edit("visible"), fields.is_public === undefined || isPublic === target?.is_public ? null : isPublic ? add("everyone") : add("familyOnly")],
    [edit("story"), read("bio")],
  ].filter((line): line is [string, string] => line[1] !== null);

  return (
    <View style={styles.lines}>
      {lines.map(([label, value]) => (
        <View key={label}>
          <Text variant="small" tone="inkSoft">
            {label}
          </Text>
          <Text>{value}</Text>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: color.surface, borderRadius: radius.l, padding: space.l, gap: space.m, marginBottom: space.l },
  top: { flexDirection: "row", alignItems: "center", gap: space.m },
  text: { flex: 1, gap: space.xs },
  lines: { gap: space.s },
  answers: { flexDirection: "row", gap: space.m },
  answer: { flex: 1 },
});
