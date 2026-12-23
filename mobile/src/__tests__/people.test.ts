import { createTranslator } from "use-intl/core";
import { buildFamily } from "@/lib/family";
import { fullName, lifeDates, otherName, type PersonText } from "@/lib/person";
import { storyPages } from "@/lib/story";
import type { Edge, Person } from "@/lib/types";
import fr from "@/messages/fr.json";

const t = createTranslator({ locale: "fr", messages: fr, namespace: "Person" }) as unknown as PersonText;

const person = (id: number, extra: Partial<Person> = {}): Person => ({
  id,
  owning_family_tree_id: 1,
  first_name: `P${id}`,
  last_name: "Diop",
  name_ar: null,
  gender: "male",
  birth_order: null,
  birth_date: null,
  death_date: null,
  bio: null,
  photo_url: null,
  is_public: true,
  ...extra,
});
let edgeId = 0;
const edge = (a: number, b: number, type: Edge["type"] = "parent_of"): Edge => ({
  id: ++edgeId,
  person_id: a,
  related_person_id: b,
  type,
});
const ids = (people: Person[]) => people.map(({ id }) => id);

describe("dates", () => {
  test("a missing death date never says the person is alive", () => {
    expect(lifeDates(person(1, { birth_date: "1853-01-01" }), t)).toBe("Né en 1853");
    expect(lifeDates(person(1, { gender: "female", death_date: "1927-01-01" }), t)).toBe("Décédée en 1927");
    expect(lifeDates(person(1, { birth_date: "1853-01-01", death_date: "1927-01-01" }), t)).toBe("1853 – 1927");
    expect(lifeDates(person(1), t)).toBeNull();
  });
});

describe("names", () => {
  test("an Arabic-only register prints the family's own spelling, once", () => {
    const p = person(1, { first_name: "سرين مختار بند", last_name: "سل", name_ar: "سرين مختار بند سل" });
    expect(fullName(p)).toBe("سرين مختار بند سل");
    expect(otherName(p)).toBeNull();
  });
  test("a Latin name keeps the Arabic one beside it", () => {
    const p = person(1, { first_name: "Bamba", last_name: "Mbacké", name_ar: "بمب" });
    expect(fullName(p)).toBe("Bamba Mbacké");
    expect(otherName(p)).toBe("بمب");
  });
});

describe("family", () => {
  test("several wives, father before mother, children by rank", () => {
    const family = buildFamily(
      [person(1), person(2, { gender: "female" }), person(3, { gender: "female" }), person(4, { birth_order: 2 }), person(5, { birth_order: 1 }), person(6)],
      [edge(1, 2, "spouse_of"), edge(3, 1, "spouse_of"), edge(2, 4), edge(1, 4), edge(1, 5), edge(1, 6)],
    );
    expect(ids(family.relatives(1).spouses)).toEqual([2, 3]);
    expect(ids(family.relatives(1).children)).toEqual([5, 4, 6]);
    expect(ids(family.relatives(4).parents)).toEqual([1, 2]);
  });

  test("oldest generation first, and a wife who married in sits with her husband", () => {
    // 1 → 2 → 3, and 9 married 2.
    const family = buildFamily(
      [person(3), person(9, { gender: "female" }), person(2), person(1)],
      [edge(2, 3), edge(9, 3), edge(1, 2), edge(2, 9, "spouse_of")],
    );
    expect(ids(family.ordered)).toEqual([1, 2, 9, 3]);
  });

  test("links to people who are not shown are ignored", () => {
    expect(buildFamily([person(1)], [edge(1, 99)]).relatives(1).children).toEqual([]);
  });

  test("a loop in the data loses nobody", () => {
    expect(ids(buildFamily([person(1), person(2)], [edge(1, 2), edge(2, 1)]).ordered).sort()).toEqual([1, 2]);
  });
});

describe("story", () => {
  const sentence = "Il fonda une école au village. ";
  test("keeps every word, in order, within the page size", () => {
    const story = `${sentence.repeat(40).trim()}\n\n${"Ses élèves vinrent de loin. ".repeat(30).trim()}`;
    const pages = storyPages(story, 300);
    expect(pages.length).toBeGreaterThan(3);
    expect(Math.max(...pages.map((p) => p.length))).toBeLessThanOrEqual(300);
    expect(pages.join(" ").replace(/\s+/g, " ")).toBe(story.replace(/\s+/g, " "));
  });
  test("cuts Arabic text between sentences", () => {
    const pages = storyPages("هل تعلم؟ ".repeat(60).trim(), 100);
    expect(pages.every((p) => p.endsWith("؟"))).toBe(true);
  });
  test("a text without punctuation is still cut between words", () => {
    expect(storyPages("mot ".repeat(200).trim(), 50).every((p) => p.length <= 50)).toBe(true);
  });
  test("an empty story has no page", () => expect(storyPages(" \n\n ")).toEqual([]));
});
