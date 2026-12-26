import { useRouter } from "expo-router";
import { useTranslations } from "use-intl";
import { PersonSearch } from "@/components/person-search";
import { Header, Screen } from "@/components/ui";

export default function Search() {
  const t = useTranslations("Search");
  const router = useRouter();
  return (
    <Screen list header={<Header back title={t("title")} />}>
      <PersonSearch onChoose={(person) => router.push({ pathname: "/person/[id]", params: { id: person.id } })} />
    </Screen>
  );
}
