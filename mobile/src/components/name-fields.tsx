import { useRef, type ComponentRef } from "react";
import { StyleSheet, TextInput, View } from "react-native";
import { useTranslations } from "use-intl";
import { Field } from "@/components/ui";
import { space } from "@/theme/tokens";

export interface NameValue {
  first: string;
  last: string;
}

export function NameFields({ value, onChange, onDone }: { value: NameValue; onChange: (value: NameValue) => void; onDone: () => void }) {
  const t = useTranslations("Name");
  const last = useRef<ComponentRef<typeof TextInput>>(null);
  const shared = { maxLength: 255, autoCapitalize: "words", autoCorrect: false } as const;
  return (
    <View style={styles.box}>
      <Field
        {...shared}
        label={t("first")}
        value={value.first}
        onChangeText={(first) => onChange({ ...value, first })}
        autoFocus
        returnKeyType="next"
        submitBehavior="submit"
        onSubmitEditing={() => last.current?.focus()}
      />
      <Field
        {...shared}
        ref={last}
        label={t("last")}
        value={value.last}
        onChangeText={(name) => onChange({ ...value, last: name })}
        returnKeyType="done"
        onSubmitEditing={onDone}
      />
    </View>
  );
}

const styles = StyleSheet.create({ box: { gap: space.l } });
