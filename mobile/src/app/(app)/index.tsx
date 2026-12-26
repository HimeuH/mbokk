import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { useTranslations } from "use-intl";
import { Button, Empty, Field, Header, IconButton, IconDisc, LoadError, Loading, Notice, Row, Screen } from "@/components/ui";
import { api, errorText } from "@/lib/api";
import { useSession } from "@/lib/session";
import type { FamilyTree } from "@/lib/types";

export default function Home() {
  const t = useTranslations("Home");
  const { signOut } = useSession();
  const trees = useQuery({ queryKey: ["trees"], queryFn: ({ signal }) => api<FamilyTree[]>("/trees", { signal }) });

  return (
    <Screen
      header={<Header title={t("title")} action={<IconButton icon="leave" label={t("leave")} onPress={() => void signOut()} />} />}
      onRefresh={() => void trees.refetch()}
      refreshing={trees.isRefetching}
    >
      {trees.isPending ? (
        <Loading />
      ) : trees.isError ? (
        <LoadError onRetry={() => void trees.refetch()} />
      ) : trees.data.length === 0 ? (
        <CreateFamily />
      ) : (
        trees.data.map((tree) => <Row key={tree.id} lead={<IconDisc name="tree" />} title={tree.name} />)
      )}
    </Screen>
  );
}

function CreateFamily() {
  const t = useTranslations("Home");
  const form = useTranslations("NewFamily");
  const errors = useTranslations("Errors");
  const queryClient = useQueryClient();
  const [name, setName] = useState("");
  const create = useMutation({
    mutationFn: () => api("/trees", { method: "POST", body: { name: name.trim() } }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["trees"] }),
  });
  return (
    <>
      <Empty icon="tree" title={t("empty")} />
      <Field
        label={form("familyName")}
        placeholder={form("familyPlaceholder")}
        value={name}
        onChangeText={setName}
        maxLength={255}
        autoCorrect={false}
      />
      {create.isError && <Notice tone="no">{errorText(create.error, errors)}</Notice>}
      <Button
        label={t("create")}
        icon="add"
        tone="yes"
        disabled={!name.trim()}
        busy={create.isPending}
        onPress={() => create.mutate()}
      />
    </>
  );
}
