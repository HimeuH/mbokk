import { useMutation } from "@tanstack/react-query";
import { useRouter } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useState } from "react";
import { useTranslations } from "use-intl";
import { ChooseCode } from "@/components/choose-code";
import { emptyPhone, PhonePad } from "@/components/phone-pad";
import { Button, Dots, Field, Header, Notice, Screen } from "@/components/ui";
import { api, errorText } from "@/lib/api";
import { useSession } from "@/lib/session";
import type { AuthResult } from "@/lib/types";

const STEPS = ["phone", "name", "family", "code"] as const;

export default function NewFamily() {
  const t = useTranslations("NewFamily");
  const common = useTranslations("Common");
  const phoneText = useTranslations("Phone");
  const errors = useTranslations("Errors");
  const router = useRouter();
  const { signIn } = useSession();

  const [step, setStep] = useState(0);
  const [phone, setPhone] = useState(emptyPhone);
  const [number, setNumber] = useState("");
  const [name, setName] = useState("");
  const [family, setFamily] = useState("");

  const start = useMutation({
    mutationFn: async (pin: string) => {
      const { token } = await api<AuthResult>("/auth/register", { method: "POST", body: { phone: number, name: name.trim() } });
      // The account now exists and cannot be registered twice. If one of these
      // fails, still go in: the family list and Me both offer to finish.
      await Promise.allSettled([
        api("/trees", { method: "POST", token, body: { name: family.trim() } }),
        api("/user/pin", { method: "POST", token, body: { pin } }),
      ]);
      return token;
    },
    onSuccess: signIn,
    // The usual refusal is about the number, so go back to it.
    onError: () => setStep(0),
  });

  const back = () => (step === 0 ? router.back() : setStep(step - 1));
  const next = () => setStep(step + 1);
  const dots = (tone?: "brand") => (
    <Dots total={STEPS.length} filled={step + 1} tone={tone} label={common("step", { step: step + 1, total: STEPS.length })} />
  );

  if (STEPS[step] === "code") {
    return (
      <Screen tone="brand" header={<Header back onBack={back} tone="brand" action={dots("brand")} />}>
        <StatusBar style="light" />
        <ChooseCode busy={start.isPending} onChosen={(pin) => start.mutate(pin)} />
      </Screen>
    );
  }

  if (STEPS[step] === "phone") {
    return (
      <Screen header={<Header back onBack={back} title={phoneText("title")} action={dots()} />}>
        {start.isError && <Notice tone="no">{errorText(start.error, errors)}</Notice>}
        <PhonePad
          value={phone}
          onChange={setPhone}
          onDone={(value) => {
            setNumber(value);
            next();
          }}
        />
      </Screen>
    );
  }

  const isName = STEPS[step] === "name";
  const value = isName ? name : family;
  return (
    <Screen
      header={<Header back onBack={back} action={dots()} />}
      footer={<Button label={common("next")} icon="yes" tone="yes" disabled={!value.trim()} onPress={next} />}
    >
      <Field
        key={step}
        label={isName ? t("yourName") : t("familyName")}
        placeholder={isName ? undefined : t("familyPlaceholder")}
        value={value}
        onChangeText={isName ? setName : setFamily}
        maxLength={255}
        autoFocus
        autoCapitalize="words"
        autoCorrect={false}
        returnKeyType="next"
        onSubmitEditing={() => value.trim() && next()}
      />
    </Screen>
  );
}
