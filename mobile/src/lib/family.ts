import type { Edge, Person } from "./types";

export interface Relatives {
  parents: Person[];
  spouses: Person[];
  children: Person[];
}

const NONE: Relatives = { parents: [], spouses: [], children: [] };

/** Eldest first where the family gave a rank, then as recorded. */
const byRank = (a: Person, b: Person) => (a.birth_order ?? Infinity) - (b.birth_order ?? Infinity) || a.id - b.id;
const fatherFirst = (a: Person, b: Person) => Number(a.gender === "female") - Number(b.gender === "female");

export interface Family {
  byId: ReadonlyMap<number, Person>;
  relatives: (id: number) => Relatives;
  /** Oldest generation first; within one, children stay in their parents' order. */
  ordered: Person[];
}

export function buildFamily(people: Person[], edges: Edge[]): Family {
  const byId = new Map(people.map((person) => [person.id, person]));
  const groups = new Map<number, Relatives>(people.map(({ id }) => [id, { parents: [], spouses: [], children: [] }]));

  const link = (id: number, group: keyof Relatives, other: number) => {
    const person = byId.get(other);
    const list = groups.get(id)?.[group];
    if (person && list && !list.includes(person)) list.push(person);
  };
  for (const { type, person_id: a, related_person_id: b } of edges) {
    if (type === "spouse_of") {
      link(a, "spouses", b);
      link(b, "spouses", a);
    } else {
      link(a, "children", b);
      link(b, "parents", a);
    }
  }
  for (const group of groups.values()) {
    // Two undefined ranks give Infinity - Infinity = NaN, which falls through to the id.
    group.children.sort(byRank);
    group.parents.sort(fatherFirst);
  }

  const relatives = (id: number) => groups.get(id) ?? NONE;
  return { byId, relatives, ordered: byGeneration(people, relatives) };
}

/**
 * Walks down from the people without recorded parents. A person is placed one
 * row below their lowest parent. Someone who only married in (no parents, but
 * a spouse who has some) is placed beside that spouse.
 */
function byGeneration(people: Person[], relatives: (id: number) => Relatives): Person[] {
  const depth = new Map<number, number>();
  const waiting = new Map(people.map(({ id }) => [id, relatives(id).parents.length]));
  const queue = people.filter(({ id }) => waiting.get(id) === 0);
  const order: Person[] = [];
  queue.forEach(({ id }) => depth.set(id, 0));
  for (let person = queue.shift(); person; person = queue.shift()) {
    order.push(person);
    for (const child of relatives(person.id).children) {
      depth.set(child.id, Math.max(depth.get(child.id) ?? 0, (depth.get(person.id) ?? 0) + 1));
      const left = (waiting.get(child.id) ?? 0) - 1;
      waiting.set(child.id, left);
      if (left === 0) queue.push(child);
    }
  }
  const position = new Map(order.map(({ id }, i) => [id, i]));
  for (const person of people) {
    const { parents, spouses } = relatives(person.id);
    const partner = parents.length === 0 && spouses.find((s) => relatives(s.id).parents.length > 0);
    if (partner) {
      depth.set(person.id, depth.get(partner.id) ?? 0);
      position.set(person.id, (position.get(partner.id) ?? 0) + 0.5);
    }
  }
  return [...people].sort(
    (a, b) =>
      (depth.get(a.id) ?? 0) - (depth.get(b.id) ?? 0) || (position.get(a.id) ?? 0) - (position.get(b.id) ?? 0),
  );
}
