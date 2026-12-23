import { stepWord, type PathStep } from "@/lib/kinship";
import type { Person } from "@/lib/types";

const step = (gender: Person["gender"], type: PathStep["type"], direction: PathStep["direction"]) =>
  stepWord({ from: {} as Person, to: { gender } as Person, type, direction });

test("says what the next person is to the one before", () => {
  expect(step("female", "parent_of", "reverse")).toBe("mother");
  expect(step("male", "parent_of", "reverse")).toBe("father");
  expect(step("female", "parent_of", "forward")).toBe("daughter");
  expect(step("male", "parent_of", "forward")).toBe("son");
  expect(step("female", "spouse_of", "reverse")).toBe("wife");
  expect(step("male", "spouse_of", "forward")).toBe("husband");
});
