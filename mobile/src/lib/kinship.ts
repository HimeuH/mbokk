import type { Person } from "./types";

/** One step of `GET /people/{id}/relationship/{other}`. */
export interface PathStep {
  from: Person;
  to: Person;
  type: "parent_of" | "spouse_of";
  /** "forward" when `from` is the parent. */
  direction: "forward" | "reverse";
}

export type StepWord = "father" | "mother" | "son" | "daughter" | "husband" | "wife";

/** What `to` is for `from`: "sa mère", "son fils". */
export function stepWord({ to, type, direction }: PathStep): StepWord {
  const woman = to.gender === "female";
  if (type === "spouse_of") return woman ? "wife" : "husband";
  if (direction === "forward") return woman ? "daughter" : "son";
  return woman ? "mother" : "father";
}
