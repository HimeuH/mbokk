import type { useTranslations } from "use-intl";
import { ARABIC } from "./script";
import type { Person } from "./types";

export type PersonText = ReturnType<typeof useTranslations<"Person">>;

/** The name as the family wrote it. Some registers are in Arabic script only. */
export function fullName(person: Person): string {
  if (person.name_ar && ARABIC.test(person.first_name)) return person.name_ar;
  return `${person.first_name} ${person.last_name}`.trim();
}

/** The Arabic name, when the main one is in Latin letters. */
export function otherName(person: Person): string | null {
  return person.name_ar && !ARABIC.test(person.first_name) ? person.name_ar : null;
}

// Stored as full dates, but only the year is really known.
const year = (date: string | null) => date?.slice(0, 4) ?? null;

/** Only the dates the register has. No death date never means "alive". */
export function lifeDates(person: Person, t: PersonText): string | null {
  const birth = year(person.birth_date);
  const death = year(person.death_date);
  const { gender } = person;
  if (birth && death) return `${birth} – ${death}`;
  if (birth) return t("bornIn", { gender, year: birth });
  if (death) return t("diedIn", { gender, year: death });
  return null;
}
