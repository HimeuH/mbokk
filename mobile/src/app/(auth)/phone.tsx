import { useRouter } from "expo-router";
import { useState } from "react";
import { useTranslations } from "use-intl";
import { emptyPhone, PhonePad } from "@/components/phone-pad";
import { Header, Screen } from "@/components/ui";

export default function Phone() {
  const t = useTranslations("Phone");
  const router = useRouter();
  const [phone, setPhone] = useState(emptyPhone);
  return (
    <Screen header={<Header back title={t("title")} />}>
      <PhonePad
        value={phone}
        onChange={setPhone}
        onDone={(number) => router.push({ pathname: "/code", params: { phone: number } })}
      />
    </Screen>
  );
}
