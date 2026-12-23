import type { Person } from "@/lib/types";

/** GET /api/people/{id}/poster — already ordered eldest first by the API. */
export interface PosterData {
  person: Person;
  /** Father, grandfather, … */
  ancestors: Person[];
  children: { person: Person; children: Person[] }[];
}

export type PosterLayout = "children" | "families" | "lineage";
export type PosterFilter = "all" | "sons" | "daughters";
export type PosterScript = "ar" | "latin";

export interface PosterEntry {
  number: number | null;
  /** Small line above the name ("بن", "fils de") — lineage only. */
  prefix: string | null;
  name: string;
  children: string[];
}

export interface PosterPage {
  title: string;
  name: string;
  dates: string | null;
  rtl: boolean;
  entries: PosterEntry[];
}

export interface PosterOptions {
  layout: PosterLayout;
  filter: PosterFilter;
  script: PosterScript;
  title: string;
  includePrivate: boolean;
  /** "بن" / "fils de", "fille de" — passed in so wording stays in messages/. */
  sonOf: string;
  daughterOf: string;
}

/** Beyond this, names get too small to read once WhatsApp has compressed them. */
const MAX_ENTRIES: Record<PosterLayout, number> = { children: 32, families: 12, lineage: 13 };

/** Longest list under one child; the rest is counted ("+24"), never dropped silently. */
const MAX_GRANDCHILDREN = 8;

function shorten(names: string[]): string[] {
  if (names.length <= MAX_GRANDCHILDREN + 1) return names;
  return [...names.slice(0, MAX_GRANDCHILDREN), `+${names.length - MAX_GRANDCHILDREN}`];
}

export function posterName(person: Person, script: PosterScript): string {
  const latin = `${person.first_name} ${person.last_name}`.trim();
  return script === "ar" ? person.name_ar?.trim() || latin : latin;
}

export function countPrivate(data: PosterData): number {
  return [
    data.person,
    ...data.ancestors,
    ...data.children.flatMap((c) => [c.person, ...c.children]),
  ].filter((p) => !p.is_public).length;
}

/** People shown in Arabic mode who have no Arabic name recorded yet. */
export function countMissingArabic(data: PosterData): number {
  return [data.person, ...data.children.map((c) => c.person)].filter((p) => !p.name_ar).length;
}

export function buildPosterPages(data: PosterData, options: PosterOptions): PosterPage[] {
  const { layout, filter, script, includePrivate } = options;
  const allowed = (p: Person) => includePrivate || p.is_public;
  const name = (p: Person) => posterName(p, script);

  let entries: PosterEntry[];

  if (layout === "lineage") {
    // Stop at the first hidden ancestor — skipping one would print a false "son of".
    const hidden = data.ancestors.findIndex((p) => !allowed(p));
    const line = [
      data.person,
      ...(hidden === -1 ? data.ancestors : data.ancestors.slice(0, hidden)),
    ];
    entries = line.map((p, i) => ({
      number: null,
      prefix:
        i === 0 ? null : line[i - 1].gender === "female" ? options.daughterOf : options.sonOf,
      name: name(p),
      children: [],
    }));
  } else {
    entries = data.children
      .filter(({ person }) => allowed(person))
      .filter(
        ({ person }) => filter === "all" || (filter === "sons") === (person.gender === "male"),
      )
      // Position, not the stored rank: a poster of daughters still starts at 1,
      // and a gap in the register never prints as a missing number.
      .map(({ person, children }, i) => ({
        number: i + 1,
        prefix: null,
        name: name(person),
        children: layout === "families" ? shorten(children.filter(allowed).map(name)) : [],
      }));
  }

  const birth = data.person.birth_date?.slice(0, 4);
  const death = data.person.death_date?.slice(0, 4);
  const shared = {
    title: options.title,
    name: name(data.person),
    dates: birth && death ? `${birth} – ${death}` : null,
    rtl: script === "ar",
  };

  // Even pages (18 + 18) rather than a full one and a near-empty one (32 + 4).
  const pageCount = Math.max(1, Math.ceil(entries.length / MAX_ENTRIES[layout]));
  const perPage = Math.ceil(entries.length / pageCount);
  return Array.from({ length: pageCount }, (_, i) => ({
    ...shared,
    entries: entries.slice(i * perPage, (i + 1) * perPage),
  }));
}
