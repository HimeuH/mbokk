/** Where families live, Senegal first. `length` is the national number. */
export const countries = [
  { code: "SN", flag: "🇸🇳", dial: "221", length: 9, groups: [2, 3, 2, 2] },
  { code: "GM", flag: "🇬🇲", dial: "220", length: 7, groups: [3, 4] },
  { code: "MR", flag: "🇲🇷", dial: "222", length: 8, groups: [2, 2, 2, 2] },
  { code: "ML", flag: "🇲🇱", dial: "223", length: 8, groups: [2, 2, 2, 2] },
  { code: "GN", flag: "🇬🇳", dial: "224", length: 9, groups: [3, 2, 2, 2] },
  { code: "CI", flag: "🇨🇮", dial: "225", length: 10, groups: [2, 2, 2, 2, 2] },
  { code: "GA", flag: "🇬🇦", dial: "241", length: 8, groups: [2, 2, 2, 2] },
  { code: "MA", flag: "🇲🇦", dial: "212", length: 9, groups: [3, 2, 2, 2] },
  { code: "FR", flag: "🇫🇷", dial: "33", length: 9, groups: [1, 2, 2, 2, 2] },
  { code: "IT", flag: "🇮🇹", dial: "39", length: 10, groups: [3, 3, 4] },
  { code: "ES", flag: "🇪🇸", dial: "34", length: 9, groups: [3, 3, 3] },
  { code: "BE", flag: "🇧🇪", dial: "32", length: 9, groups: [3, 2, 2, 2] },
  { code: "US", flag: "🇺🇸", dial: "1", length: 10, groups: [3, 3, 4] },
] as const;

export type Country = (typeof countries)[number];

export function formatNational(digits: string, country: Country): string {
  const parts: string[] = [];
  let at = 0;
  for (const size of country.groups) {
    if (at >= digits.length) break;
    parts.push(digits.slice(at, at + size));
    at += size;
  }
  return parts.join(" ");
}

/**
 * Adds a digit the way people dial: in France the leading 0 is dropped after
 * the country code. Italy and Ivory Coast keep theirs.
 */
export function addDigit(digits: string, digit: string, country: Country): string {
  const keepsZero = country.code === "IT" || country.code === "CI";
  if (digits === "" && digit === "0" && !keepsZero) return "";
  return digits.length >= country.length ? digits : digits + digit;
}

export const isComplete = (digits: string, country: Country) =>
  digits.length === country.length || (country.code === "IT" && digits.length === 9);

/** The one spelling the API stores (api/app/Support/PhoneNumber.php). */
export const toInternational = (digits: string, country: Country) => `+${country.dial}${digits}`;

/** "+221 77 555 01 42": for reading only, never sent back. */
export function readablePhone(phone: string): string {
  const country = countries.find(({ dial }) => phone.startsWith(`+${dial}`));
  return country ? `+${country.dial} ${formatNational(phone.slice(country.dial.length + 1), country)}` : phone;
}
