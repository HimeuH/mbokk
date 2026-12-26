import { Text as NativeText, type TextProps as NativeTextProps } from "react-native";
import { arabicLineRatio, color, font, type, type ColorName, type TypeVariant } from "@/theme/tokens";

const ARABIC = /[\u0600-\u06ff\u0750-\u077f\u08a0-\u08ff\ufb50-\ufdff\ufe70-\ufeff]/;

export interface TextProps extends NativeTextProps {
  variant?: TypeVariant;
  tone?: ColorName;
  center?: boolean;
}

const LATIN = /[A-Za-z\u00c0-\u024f]/;

/** Direction of the first letter, so "Famille Syll · سل" still reads left to right. */
const startsArabic = (text: string) => {
  const latin = text.search(LATIN);
  const arabic = text.search(ARABIC);
  return arabic !== -1 && (latin === -1 || arabic < latin);
};

/** The only way to print text. Arabic script gets its own face and line height. */
export function Text({ variant = "body", tone = "ink", center, style, children, ...rest }: TextProps) {
  const base = type[variant];
  const isArabic = typeof children === "string" && ARABIC.test(children);
  return (
    <NativeText
      {...rest}
      style={[
        base,
        { color: color[tone] },
        isArabic && {
          fontFamily: font.arabic,
          lineHeight: Math.round(base.fontSize * arabicLineRatio),
          writingDirection: startsArabic(children) ? "rtl" : "ltr",
        },
        center && { textAlign: "center" },
        style,
      ]}
    >
      {children}
    </NativeText>
  );
}
