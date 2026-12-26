import { Text as NativeText, type TextProps as NativeTextProps } from "react-native";
import { ARABIC, startsArabic } from "@/lib/script";
import { arabicLineRatio, color, font, type, type ColorName, type TypeVariant } from "@/theme/tokens";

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
