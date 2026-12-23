import { useTranslations } from "use-intl";
import { Avatar, Row } from "@/components/ui";
import { fullName, lifeDates } from "@/lib/person";
import type { Person } from "@/lib/types";

/** A person in a list. The line below says whose child they are, when known. */
export function PersonRow({
  person,
  parents = [],
  subtitle,
  onPress,
  selected,
}: {
  person: Person;
  parents?: Person[];
  subtitle?: string | null;
  onPress: () => void;
  selected?: boolean;
}) {
  const t = useTranslations("Person");
  const childOf =
    parents.length > 0
      ? t("childOf", { gender: person.gender, parents: parents.map(fullName).join(" · ") })
      : null;
  return (
    <Row
      lead={<Avatar person={person} size={56} ring={selected} />}
      title={fullName(person)}
      subtitle={subtitle ?? ([childOf, lifeDates(person, t)].filter(Boolean).join("\n") || null)}
      onPress={onPress}
      selected={selected}
    />
  );
}
