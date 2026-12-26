/**
 * Every colour, size and font of the app. Meaning and rules:
 * docs/design-system.md. Nothing outside this folder may hardcode one.
 */
export const color = {
  bg: "#ffffff",
  surface: "#f3f3fa",
  ink: "#15172e",
  inkSoft: "#555872",
  line: "#e2e3ee",
  lineStrong: "#b9bbdc",

  brand: "#2b2f86",
  brandTint: "#e9e9f6",
  onBrand: "#ffffff",
  onBrandSoft: "#dcdefa",
  brandKey: "#44489a",

  /** Orange: sound, nothing else. */
  voice: "#dd5a0a",
  voiceTint: "#ffe6cf",
  onVoiceTint: "#a63e00",

  /** Green: yes, next, save, send. */
  yes: "#0f7d42",
  yesTint: "#e3f5ea",
  onYes: "#ffffff",

  /** Red: no, refuse, delete. */
  no: "#c22f3d",
  noTint: "#fbe3e5",
  onNo: "#ffffff",
} as const;

/** Backgrounds behind a person without a photo; picked by id, no meaning. */
export const portrait = [
  { ground: "#ffdf9a", cloth: "#7a3fb0" },
  { ground: "#c9e8df", cloth: "#1c6f7c" },
  { ground: "#ffd0bd", cloth: "#a8443a" },
  { ground: "#d6dcff", cloth: "#2b2f86" },
  { ground: "#d3ecc9", cloth: "#2f6b3a" },
  { ground: "#f8d0dc", cloth: "#86164b" },
] as const;

export const portraitSkin = "#7a4a2c";
export const portraitHeadwear = "#ffffff";

export const space = { xs: 4, s: 8, m: 12, l: 16, xl: 24, xxl: 32, xxxl: 48 } as const;

export const radius = { m: 16, l: 24, full: 999 } as const;

/** Smallest height of anything that can be pressed. */
export const touch = { min: 48, base: 56, large: 72 } as const;

export const font = {
  regular: "Lexend_400Regular",
  semibold: "Lexend_600SemiBold",
  bold: "Lexend_700Bold",
  arabic: "NotoNaskhArabic_600SemiBold",
} as const;

export const type = {
  title: { fontFamily: font.bold, fontSize: 26, lineHeight: 32 },
  heading: { fontFamily: font.semibold, fontSize: 20, lineHeight: 26 },
  /** Long reading: a life story. */
  story: { fontFamily: font.regular, fontSize: 20, lineHeight: 33 },
  body: { fontFamily: font.regular, fontSize: 17, lineHeight: 26 },
  label: { fontFamily: font.semibold, fontSize: 16, lineHeight: 22 },
  small: { fontFamily: font.regular, fontSize: 15, lineHeight: 21 },
} as const;

/** Arabic letters need more height or their marks are cut. */
export const arabicLineRatio = 1.7;

export type ColorName = keyof typeof color;
export type TypeVariant = keyof typeof type;
