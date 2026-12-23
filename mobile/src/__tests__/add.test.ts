import { buildFamily } from "@/lib/family";
import { matchesName, nameFields, sameName } from "@/lib/names";
import type { Person } from "@/lib/types";
import { isProposal, personBody } from "@/lib/write";

jest.mock("@/lib/photo", () => ({ photoPart: async () => new Blob(["x"], { type: "image/jpeg" }) }));

const person = (id: number, first_name: string, last_name: string, extra: Partial<Person> = {}): Person => ({
  id,
  owning_family_tree_id: 1,
  first_name,
  last_name,
  name_ar: null,
  gender: "female",
  birth_order: null,
  birth_date: null,
  death_date: null,
  bio: null,
  photo_url: null,
  is_public: true,
  ...extra,
});

const aida = person(1, "Aïda", "Fall");
const arabic = person(2, "سرين", "سل", { name_ar: "سَرين سل", gender: "male" });
const family = buildFamily([aida, arabic, person(3, "Aïda", "Fall", { gender: "male" })], []);

test("the same name is found whatever the accents, capitals or vowel marks", () => {
  expect(sameName(family, " aida ", "FALL", "female", new Set())).toEqual([aida]);
  expect(sameName(family, "سرين", "سل", "male", new Set())).toEqual([arabic]);
});

test("people already linked are not offered again", () => {
  expect(sameName(family, "Aida", "Fall", "female", new Set([1]))).toEqual([]);
});

test("search matches the start of any word, in any order", () => {
  expect(matchesName(aida, "fa ai")).toBe(true);
  expect(matchesName(aida, "ida")).toBe(false);
  expect(matchesName(arabic, "سر")).toBe(true);
});

test("a name typed in Arabic is kept as the Arabic name; a Latin one is never converted", () => {
  expect(nameFields(" سرين ", "سل")).toEqual({ first_name: "سرين", last_name: "سل", name_ar: "سرين سل" });
  expect(nameFields("Awa", "Diop")).toEqual({ first_name: "Awa", last_name: "Diop" });
});

test("without a photo the change is sent as JSON, with one as a form the server understands", async () => {
  const fields = { first_name: "Awa", is_public: false, relative_id: 3, bio: undefined };
  expect(await personBody(fields)).toBe(fields);
  const form = (await personBody(fields, "file:///x.jpg")) as globalThis.FormData;
  expect(form).toBeInstanceOf(FormData);
});

test("a contributor's answer is recognised as a request", () => {
  expect(isProposal({ id: 1, target_type: "person" })).toBe(true);
  expect(isProposal(aida)).toBe(false);
});
