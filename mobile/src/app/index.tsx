import { useTranslations } from "use-intl";
import { Header, Screen } from "@/components/ui";

export default function Home() {
  const t = useTranslations("Home");
  return <Screen header={<Header title={t("title")} />}>{null}</Screen>;
}
