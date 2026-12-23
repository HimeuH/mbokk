import type { Person } from "@/lib/types";

// Stored as full ISO dates (YYYY-MM-DD) but we only ever have year precision.
const year = (d: string | null | undefined) => d?.slice(0, 4) ?? null;

/**
 * Prints only the dates the register has. A missing death date means "not
 * recorded", never "still alive": most people here are ancestors.
 *
 * `t` is the translator for the "Person" namespace.
 */
export function lifeDates(
  person: Person,
  t: (key: "bornIn" | "diedIn", values: { gender: string; year: string }) => string,
): string | null {
  const birth = year(person.birth_date);
  const death = year(person.death_date);
  if (birth && death) return `${birth} – ${death}`;
  if (birth) return t("bornIn", { gender: person.gender, year: birth });
  if (death) return t("diedIn", { gender: person.gender, year: death });
  return null;
}
