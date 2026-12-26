import { isYear, toDate } from "@/lib/year";

test("a year typed alone becomes a date; an unchanged one keeps its day", () => {
  expect(toDate("1890", null)).toBe("1890-01-01");
  expect(toDate("1853", "1853-07-12")).toBe("1853-07-12");
  expect(toDate("", "1853-07-12")).toBeNull();
});

test("unknown is allowed, nonsense and the future are not", () => {
  expect(["", "1850", "0632"].every(isYear)).toBe(true);
  expect(["18", "18a0", "9999", "0001"].some(isYear)).toBe(false);
});
