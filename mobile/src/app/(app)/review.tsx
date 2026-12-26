import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { StatusBar } from "expo-status-bar";
import { useCallback, useState } from "react";
import { StyleSheet, View } from "react-native";
import { useTranslations } from "use-intl";
import { ChooseCode } from "@/components/choose-code";
import { CodePad } from "@/components/code-pad";
import { ProposalCard } from "@/components/proposal-card";
import { Button, Empty, Header, IconDisc, LoadError, Loading, Notice, Screen, Text } from "@/components/ui";
import { api, ApiError, errorText } from "@/lib/api";
import { readablePhone } from "@/lib/phone";
import { useFamily } from "@/lib/queries";
import { userQuery } from "@/lib/query-options";
import type { AccessRequest, EditProposal } from "@/lib/types";
import { useBackStep } from "@/lib/use-back-step";
import { useRefresh } from "@/lib/write";
import { color, radius, space } from "@/theme/tokens";

/** What waits for the head of the family. Each answer asks for the code. */
export default function Review() {
  const t = useTranslations("Review");
  const errors = useTranslations("Errors");
  const queryClient = useQueryClient();
  const refresh = useRefresh();
  const { query, tree, family } = useFamily();
  const user = useQuery(userQuery);
  const [answer, setAnswer] = useState<{ proposal: EditProposal; yes: boolean } | null>(null);

  const slug = tree?.slug;
  const proposals = useQuery({
    queryKey: ["proposals", slug],
    queryFn: ({ signal }) => api<EditProposal[]>(`/trees/${slug}/proposals`, { signal }),
    enabled: !!slug,
  });
  const access = useQuery({
    queryKey: ["access", slug],
    queryFn: ({ signal }) => api<AccessRequest[]>(`/trees/${slug}/access-requests`, { signal }),
    enabled: !!slug,
  });

  const send = useMutation({
    mutationFn: ({ pin, proposal, yes }: { pin: string; proposal: EditProposal; yes: boolean }) =>
      api(`/proposals/${proposal.id}/${yes ? "approve" : "reject"}`, { method: "POST", body: { pin } }),
    onSuccess: async () => {
      setAnswer(null);
      // A first answer also sets the code.
      await Promise.all([refresh(), queryClient.invalidateQueries({ queryKey: userQuery.queryKey })]);
    },
    onError: (error) => {
      // Only a wrong code is worth another try on the code screen.
      if (!(error instanceof ApiError && error.errors?.pin)) setAnswer(null);
    },
  });
  const dismiss = useMutation({
    mutationFn: (id: number) => api(`/access-requests/${id}/dismiss`, { method: "POST" }),
    onSuccess: async () => {
      await Promise.all([refresh(), queryClient.invalidateQueries({ queryKey: ["access"] })]);
    },
  });
  const back = useCallback(() => {
    send.reset();
    setAnswer(null);
  }, [send]);
  useBackStep(answer !== null, back);

  if (answer && user.data) {
    const pad = {
      busy: send.isPending,
      error: send.isError ? errorText(send.error, errors) : null,
    };
    const submit = (pin: string) => send.mutate({ pin, ...answer });
    return (
      <Screen tone="brand" header={<Header back onBack={back} tone="brand" title={answer.yes ? t("accept") : t("refuse")} />}>
        <StatusBar style="light" />
        {user.data.has_pin ? <CodePad {...pad} title={t("code")} onCode={submit} /> : <ChooseCode {...pad} onChosen={submit} />}
      </Screen>
    );
  }

  const parts = [query, proposals, access, user];
  const failed = parts.some((part) => part.isError && !part.data);
  const ready = family && query.data && proposals.data && access.data && user.data;
  const problem = send.error ?? dismiss.error;
  return (
    <Screen
      header={<Header back title={t("title")} />}
      onRefresh={() => parts.forEach((part) => void part.refetch())}
      refreshing={proposals.isRefetching}
    >
      {problem && (
        <View style={styles.problem}>
          <Notice tone="no">{errorText(problem, errors)}</Notice>
        </View>
      )}
      {!ready ? (
        failed ? (
          <LoadError onRetry={() => parts.forEach((part) => void part.refetch())} />
        ) : (
          <Loading />
        )
      ) : proposals.data.length + access.data.length === 0 ? (
        <Empty icon="yes" title={t("empty")} />
      ) : (
        <>
          {access.data.map((request) => (
            <View key={request.id} style={styles.card}>
              <View style={styles.top}>
                <IconDisc name="help" size={72} />
                <View style={styles.text}>
                  <Text variant="label" tone="brand">
                    {t("wantsIn")}
                  </Text>
                  <Text variant="heading">{readablePhone(request.phone)}</Text>
                </View>
              </View>
              {request.message && <Text>{request.message}</Text>}
              <Text variant="small" tone="inkSoft">
                {t("wantsInBody")}
              </Text>
              <Button label={t("dismiss")} icon="no" tone="soft" disabled={dismiss.isPending} onPress={() => dismiss.mutate(request.id)} />
            </View>
          ))}
          {proposals.data.map((proposal) => (
            <ProposalCard
              key={proposal.id}
              proposal={proposal}
              family={family}
              edges={query.data.relationships}
              onAnswer={(yes) => {
                send.reset();
                setAnswer({ proposal, yes });
              }}
            />
          ))}
        </>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  problem: { marginBottom: space.l },
  card: { backgroundColor: color.surface, borderRadius: radius.l, padding: space.l, gap: space.m, marginBottom: space.l },
  top: { flexDirection: "row", alignItems: "center", gap: space.m },
  text: { flex: 1, gap: space.xs },
});
