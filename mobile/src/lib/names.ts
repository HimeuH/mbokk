import type { Family } from "./family";
import { ARABIC } from "./script";
import type { Person } from "./types";

/** "Aïda  FALL" and "Aida Fall" are the same name to a reader. */
export const plain = (text: string) =>
  text
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();

/** Every word typed must start a word of the name, in any order. */
export function matchesName(person: Person, typed: string): boolean {
  const words = plain(`${person.first_name} ${person.last_name} ${person.name_ar ?? ""}`).split(" ");
  return plain(typed)
    .split(" ")
    .every((part) => words.some((word) => word.startsWith(part)));
}

/** People already in the register under this name, so nobody is added twice. */
export function sameName(family: Family, first: string, last: string, gender: Person["gender"], except: Set<number>): Person[] {
  const typed = plain(`${first} ${last}`);
  return family.ordered.filter(
    (person) =>
      person.gender === gender &&
      !except.has(person.id) &&
      (plain(`${person.first_name} ${person.last_name}`) === typed || (!!person.name_ar && plain(person.name_ar) === typed)),
  );
}

/** A name typed in Arabic letters is also the person's Arabic name, as is. */
export function nameFields(first: string, last: string) {
  const names = { first_name: first.trim(), last_name: last.trim() };
  const full = `${names.first_name} ${names.last_name}`;
  return ARABIC.test(names.first_name) && ARABIC.test(names.last_name) ? { ...names, name_ar: full } : names;
}
