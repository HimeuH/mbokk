import { Text as NativeText, type TextProps as NativeTextProps } from "react-native";
import { arabicLineRatio, color, font, type, type ColorName, type TypeVariant } from "@/theme/tokens";

const ARABIC = /[\u0600-\u06ff\u0750-\u077f\u08a0-\u08ff\ufb50-\ufdff\ufe70-\ufeff]/;

export interface TextProps extends NativeTextProps {
  variant?: TypeVariant;
  tone?: ColorName;
  center?: boolean;
}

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
          writingDirection: "rtl",
        },
        center && { textAlign: "center" },
        style,
      ]}
    >
      {children}
    </NativeText>
  );
}
