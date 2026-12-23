import { useMutation, useQuery } from "@tanstack/react-query";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useState } from "react";
import { useTranslations } from "use-intl";
import { ActivityIndicator, View } from "react-native";
import { emptyPhone, PhonePad } from "@/components/phone-pad";
import { Button, Empty, Field, Header, IconDisc, LoadError, Notice, Row, Screen, Text } from "@/components/ui";
import { api, errorText } from "@/lib/api";
import { useDebounced } from "@/lib/use-debounced";
import type { FamilyTree } from "@/lib/types";
import { color, space } from "@/theme/tokens";

/** No code, or a lost one: ask the family for a new invitation. */
export default function Help() {
  const params = useLocalSearchParams<{ phone?: string }>();
  const t = useTranslations("Help");
  const phoneText = useTranslations("Phone");
  const errors = useTranslations("Errors");
  const router = useRouter();

  const [phone, setPhone] = useState(emptyPhone);
  const [number, setNumber] = useState(params.phone ?? "");
  const [name, setName] = useState("");
  const [family, setFamily] = useState<FamilyTree | null>(null);
  const term = useDebounced(name.trim());

  const search = useQuery({
    queryKey: ["family-search", term],
    queryFn: ({ signal }) => api<{ trees: FamilyTree[] }>(`/search?q=${encodeURIComponent(term)}`, { signal }),
    enabled: term.length >= 2,
  });
  const ask = useMutation({
    mutationFn: (tree: FamilyTree) =>
      api(`/trees/${tree.slug}/access-requests`, { method: "POST", body: { phone: number } }),
  });

  if (ask.isSuccess) {
    return (
      <Screen footer={<Button label={t("done")} icon="yes" onPress={() => router.dismissTo("/")} />}>
        <Empty icon="yes" title={t("sent")} body={t("sentBody")} />
      </Screen>
    );
  }

  if (!number) {
    return (
      <Screen header={<Header back title={phoneText("title")} />}>
        <PhonePad value={phone} onChange={setPhone} onDone={setNumber} />
      </Screen>
    );
  }

  return (
    <Screen
      header={<Header back title={t("title")} />}
      footer={
        <Button
          label={t("ask")}
          icon="help"
          tone="yes"
          disabled={!family}
          busy={ask.isPending}
          onPress={() => family && ask.mutate(family)}
        />
      }
    >
      <View style={{ gap: space.l }}>
        <Text>{t("body")}</Text>
        <Field
          label={t("search")}
          value={name}
          onChangeText={(value) => {
            setName(value);
            setFamily(null);
          }}
          autoCorrect={false}
          returnKeyType="search"
        />
        {ask.isError && <Notice tone="no">{errorText(ask.error, errors)}</Notice>}
      </View>
      {search.isError ? (
        <LoadError onRetry={() => void search.refetch()} />
      ) : search.isFetching ? (
        <ActivityIndicator color={color.brand} style={{ margin: space.xl }} />
      ) : (
        <>
          {search.data?.trees.map((tree) => (
            <Row
              key={tree.id}
              lead={<IconDisc name="tree" />}
              title={tree.name}
              selected={family?.id === tree.id}
              onPress={() => setFamily(tree)}
              trailing={family?.id === tree.id ? <IconDisc name="yes" size={36} tone="yes" ink="onYes" /> : null}
            />
          ))}
          {search.data?.trees.length === 0 && (
            <Text tone="inkSoft" style={{ marginTop: space.l }}>
              {t("none")}
            </Text>
          )}
        </>
      )}
    </Screen>
  );
}
