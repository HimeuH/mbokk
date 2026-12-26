import { useMutation } from "@tanstack/react-query";
import { useLocalSearchParams, useRouter } from "expo-router";
import { StyleSheet, View } from "react-native";
import { useTranslations } from "use-intl";
import { FamilyMark } from "@/components/family-mark";
import { Button, Header, Notice, Screen, Text } from "@/components/ui";
import { ApiError, api, errorText } from "@/lib/api";
import { useSession } from "@/lib/session";
import type { AuthResult } from "@/lib/types";
import { space } from "@/theme/tokens";

/**
 * An invitation works once, so it is only used on a tap, never when the
 * screen opens.
 */
export default function Invite() {
  const { token } = useLocalSearchParams<{ token: string }>();
  const t = useTranslations("Invite");
  const errors = useTranslations("Errors");
  const router = useRouter();
  const { signIn } = useSession();

  const claim = useMutation({
    mutationFn: () => api<AuthResult>(`/invite/${encodeURIComponent(token)}`, { method: "POST" }),
    onSuccess: async (result) => {
      await signIn(result.token);
      router.replace(result.user.has_pin ? "/" : "/choose-code");
    },
  });
  const expired = claim.error instanceof ApiError && claim.error.status === 422;

  return (
    <Screen
      header={<Header back />}
      footer={<Button label={t("enter")} icon="yes" tone="yes" busy={claim.isPending} disabled={expired} onPress={() => claim.mutate()} />}
    >
      <View style={styles.middle}>
        <FamilyMark />
        <Text variant="title" center accessibilityRole="header">
          {t("title")}
        </Text>
        <Text tone="inkSoft" center>
          {t("body")}
        </Text>
        {claim.isError && <Notice tone="no">{expired ? t("expired") : errorText(claim.error, errors)}</Notice>}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  middle: { flex: 1, alignItems: "center", justifyContent: "center", gap: space.l },
});
