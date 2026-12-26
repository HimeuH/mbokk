import { useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { useTranslations } from "use-intl";
import { IconButton, Keypad, Text } from "@/components/ui";
import { addDigit, countries, formatNational, isComplete, toInternational, type Country } from "@/lib/phone";
import { color, radius, space, touch } from "@/theme/tokens";

export interface PhoneValue {
  digits: string;
  country: Country;
}

export const emptyPhone: PhoneValue = { digits: "", country: countries[0] };

interface PhonePadProps {
  value: PhoneValue;
  onChange: (value: PhoneValue) => void;
  onDone: (phone: string) => void;
}

/** A phone number typed exactly like making a call. */
export function PhonePad({ value, onChange, onDone }: PhonePadProps) {
  const t = useTranslations("Phone");
  const [choosing, setChoosing] = useState(false);
  const { digits, country } = value;

  if (choosing) {
    return (
      <View style={styles.countries}>
        {countries.map((option) => (
          <Pressable
            key={option.code}
            accessibilityRole="button"
            accessibilityLabel={t(`countries.${option.code}`)}
            onPress={() => {
              onChange({ digits: "", country: option });
              setChoosing(false);
            }}
            style={[styles.country, option.code === country.code && { backgroundColor: color.brandTint }]}
          >
            <Text variant="title">{option.flag}</Text>
            <Text variant="small" center>
              {t(`countries.${option.code}`)}
            </Text>
          </Pressable>
        ))}
      </View>
    );
  }

  return (
    <View style={styles.box}>
      <View style={styles.number}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t("changeCountry", { country: t(`countries.${country.code}`) })}
          onPress={() => setChoosing(true)}
          style={styles.flag}
        >
          <Text variant="heading">{`${country.flag} +${country.dial}`}</Text>
        </Pressable>
        <Text variant="title" style={styles.digits} accessibilityLiveRegion="polite" numberOfLines={1} adjustsFontSizeToFit>
          {formatNational(digits, country) || " "}
        </Text>
      </View>
      <Keypad
        onDigit={(digit) => onChange({ country, digits: addDigit(digits, digit, country) })}
        onErase={() => onChange({ country, digits: digits.slice(0, -1) })}
        start={
          <IconButton
            icon="erase"
            label={t("erase")}
            size={touch.base}
            disabled={!digits}
            onPress={() => onChange({ country, digits: digits.slice(0, -1) })}
          />
        }
        end={
          <View style={styles.done}>
            <IconButton
              icon="yes"
              label={t("next")}
              tone="yes"
              size={touch.base}
              disabled={!isComplete(digits, country)}
              onPress={() => onDone(toInternational(digits, country))}
            />
          </View>
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  box: { gap: space.xl, flex: 1, justifyContent: "space-between" },
  number: {
    direction: "ltr",
    flexDirection: "row",
    alignItems: "center",
    gap: space.m,
    borderBottomWidth: 3,
    borderBottomColor: color.brand,
    paddingBottom: space.s,
  },
  flag: {
    minHeight: touch.min,
    paddingHorizontal: space.m,
    borderRadius: radius.m,
    backgroundColor: color.surface,
    justifyContent: "center",
  },
  digits: { flex: 1 },
  done: { width: "31.5%", alignItems: "center", justifyContent: "center" },
  countries: { flexDirection: "row", flexWrap: "wrap", gap: space.s },
  country: {
    width: "31%",
    minHeight: 88,
    borderRadius: radius.m,
    backgroundColor: color.surface,
    alignItems: "center",
    justifyContent: "center",
    gap: space.xs,
    padding: space.xs,
  },
});
