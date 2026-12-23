export const ARABIC = /[\u0600-\u06ff\u0750-\u077f\u08a0-\u08ff\ufb50-\ufdff\ufe70-\ufeff]/;
const LATIN = /[A-Za-z\u00c0-\u024f]/;

/** Direction of the first letter, so "Famille Syll · سل" still reads left to right. */
export function startsArabic(text: string): boolean {
  const latin = text.search(LATIN);
  const arabic = text.search(ARABIC);
  return arabic !== -1 && (latin === -1 || arabic < latin);
}
