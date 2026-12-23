import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import * as Clipboard from "expo-clipboard";
import * as Linking from "expo-linking";
import { useCallback, useState } from "react";
import { StyleSheet, View } from "react-native";
import { useTranslations } from "use-intl";
import { Choice } from "@/components/choice";
import { emptyPhone, PhonePad } from "@/components/phone-pad";
import { Button, Header, Icon, IconDisc, LoadError, Loading, Notice, Row, Screen, Text } from "@/components/ui";
import { api, errorText } from "@/lib/api";
import { useCurrentFamily } from "@/lib/current-family";
import { readablePhone } from "@/lib/phone";
import type { FamilyTree, TreeMember } from "@/lib/types";
import { useBackStep } from "@/lib/use-back-step";
import { whatsappUrl } from "@/lib/whatsapp";
import { space } from "@/theme/tokens";

type Role = "contributor" | "admin";
type Step = { at: "list" } | { at: "phone" } | { at: "role"; phone: string } | { at: "send"; phone: string; url: string };

export default function Members() {
  const { tree } = useCurrentFamily();
  return tree ? <Invite tree={tree} /> : <Screen header={<Header back />}>{<Loading />}</Screen>;
}

function Invite({ tree }: { tree: FamilyTree }) {
  const t = useTranslations("Members");
  const phoneText = useTranslations("Phone");
  const errors = useTranslations("Errors");
  const queryClient = useQueryClient();
  const [step, setStep] = useState<Step>({ at: "list" });
  const [typed, setTyped] = useState(emptyPhone);
  const [role, setRole] = useState<Role>("contributor");
  const [copied, setCopied] = useState(false);

  const members = useQuery({
    queryKey: ["members", tree.slug],
    queryFn: ({ signal }) => api<TreeMember[]>(`/trees/${tree.slug}/members`, { signal }),
  });

  const invite = useMutation({
    mutationFn: (who: { phone: string; role: Role }) =>
      api<{ invite_url: string }>(`/trees/${tree.slug}/members`, { method: "POST", body: who }),
    onSuccess: ({ invite_url: url }, { phone }) => {
      setCopied(false);
      setTyped(emptyPhone);
      setStep({ at: "send", phone, url });
      void queryClient.invalidateQueries({ queryKey: ["members"] });
      void queryClient.invalidateQueries({ queryKey: ["trees"] });
      void queryClient.invalidateQueries({ queryKey: ["access"] });
    },
  });

  const back = useCallback(() => {
    invite.reset();
    setStep((current) => (current.at === "role" ? { at: "phone" } : { at: "list" }));
  }, [invite]);
  useBackStep(step.at !== "list", back);
  const problem = invite.isError && <Notice tone="no">{errorText(invite.error, errors)}</Notice>;

  if (step.at === "phone") {
    return (
      <Screen header={<Header back onBack={back} title={t("theirPhone")} />}>
        <PhonePad
          value={typed}
          onChange={setTyped}
          onDone={(phone) => {
            // Someone already here keeps their role: inviting again must not demote them.
            const member = members.data?.find((m) => m.user.phone === phone);
            setRole(member?.role === "admin" ? "admin" : "contributor");
            setStep({ at: "role", phone });
          }}
        />
      </Screen>
    );
  }

  if (step.at === "role") {
    return (
      <Screen
        header={<Header back onBack={back} title={t("canDo")} />}
        footer={
          <Button
            label={phoneText("next")}
            icon="yes"
            tone="yes"
            busy={invite.isPending}
            onPress={() => invite.mutate({ phone: step.phone, role })}
          />
        }
      >
        {problem}
        <Choice icon="help" title={t("contributor")} selected={role === "contributor"} onPress={() => setRole("contributor")} />
        <Choice icon="review" title={t("admin")} selected={role === "admin"} onPress={() => setRole("admin")} />
      </Screen>
    );
  }

  if (step.at === "send") {
    const message = t("message", { family: tree.name, url: step.url });
    return (
      <Screen
        header={<Header back onBack={back} title={t("ready")} />}
        footer={
          <>
            <Button label={t("whatsapp")} icon="message" tone="yes" onPress={() => void Linking.openURL(whatsappUrl(step.phone, message))} />
            <Button
              label={copied ? t("copied") : t("copy")}
              icon={copied ? "yes" : "link"}
              tone="soft"
              onPress={() => void Clipboard.setStringAsync(message).then(() => setCopied(true))}
            />
          </>
        }
      >
        <View style={styles.ready}>
          <IconDisc name="message" size={96} />
          <Text variant="heading" center>
            {readablePhone(step.phone)}
          </Text>
          <Text tone="inkSoft" center>
            {t("readyBody")}
          </Text>
        </View>
      </Screen>
    );
  }

  return (
    <Screen
      header={<Header back title={t("title")} />}
      footer={<Button label={t("invite")} icon="add" tone="yes" onPress={() => setStep({ at: "phone" })} />}
    >
      {problem}
      {members.isPending ? (
        <Loading />
      ) : members.isError ? (
        <LoadError onRetry={() => void members.refetch()} />
      ) : (
        <>
          {members.data.map(({ id, role: held, user }) => (
            <Row
              key={id}
              lead={<IconDisc name="me" />}
              title={user.name ?? readablePhone(user.phone)}
              subtitle={[user.name && readablePhone(user.phone), t(`roles.${held}`)].filter(Boolean).join("\n")}
              trailing={held === "owner" ? null : <Icon name="message" tone="brand" />}
              onPress={
                held === "owner" ? undefined : () => !invite.isPending && invite.mutate({ phone: user.phone, role: held })
              }
            />
          ))}
          <Text variant="small" tone="inkSoft" style={styles.hint}>
            {t("again")}
          </Text>
        </>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  ready: { flex: 1, alignItems: "center", justifyContent: "center", gap: space.m },
  hint: { marginTop: space.l },
});
