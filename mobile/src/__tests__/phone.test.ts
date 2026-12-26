import { inviteToken } from "@/lib/invite";
import { addDigit, countries, formatNational, isComplete, toInternational } from "@/lib/phone";

const country = (code: string) => countries.find((c) => c.code === code)!;
const dial = (number: string, code: string) =>
  [...number].reduce((digits, digit) => addDigit(digits, digit, country(code)), "");

test("a Senegalese number is grouped as people write it", () => {
  const digits = dial("775550142", "SN");
  expect(formatNational(digits, country("SN"))).toBe("77 555 01 42");
  expect(isComplete(digits, country("SN"))).toBe(true);
  expect(toInternational(digits, country("SN"))).toBe("+221775550142");
});

test("the French leading 0 is dropped, the Italian and Ivorian ones are kept", () => {
  expect(toInternational(dial("0612345678", "FR"), country("FR"))).toBe("+33612345678");
  expect(dial("0701020304", "CI")).toBe("0701020304");
  expect(dial("0212345678", "IT")).toBe("0212345678");
});

test("extra digits are ignored", () => {
  expect(dial("7755501429999", "SN")).toBe("775550142");
});

test("an unfinished number is still formatted, and not complete", () => {
  expect(formatNational("7755", country("SN"))).toBe("77 55");
  expect(isComplete("7755", country("SN"))).toBe(false);
});

test("the invitation is found inside a whole message", () => {
  const token = "a".repeat(40);
  expect(inviteToken(`Assalamou aleykoum ! https://mbokk.vercel.app/invite/${token} à bientôt`)).toBe(token);
  expect(inviteToken("https://mbokk.vercel.app/people/12")).toBeNull();
});
