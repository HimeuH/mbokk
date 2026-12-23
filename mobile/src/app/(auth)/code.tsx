import { useMutation } from "@tanstack/react-query";
import { useLocalSearchParams, useRouter } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useTranslations } from "use-intl";
import { CodePad } from "@/components/code-pad";
import { Header, IconButton, Screen } from "@/components/ui";
import { api, errorText } from "@/lib/api";
import { useSession } from "@/lib/session";
import type { AuthResult } from "@/lib/types";
import { touch } from "@/theme/tokens";

/** Coming back: phone number, then code. */
export default function Code() {
  const { phone } = useLocalSearchParams<{ phone: string }>();
  const t = useTranslations("Code");
  const help = useTranslations("Help");
  const errors = useTranslations("Errors");
  const router = useRouter();
  const { signIn } = useSession();

  const login = useMutation({
    mutationFn: (pin: string) => api<AuthResult>("/auth/login", { method: "POST", body: { phone, pin } }),
    onSuccess: ({ token }) => signIn(token),
  });

  return (
    <Screen tone="brand" header={<Header back tone="brand" />}>
      <StatusBar style="light" />
      <CodePad
        title={t("enter")}
        busy={login.isPending}
        error={login.isError ? errorText(login.error, errors) : null}
        onCode={(pin) => login.mutate(pin)}
        help={
          <IconButton
            icon="help"
            label={help("short")}
            size={touch.min}
            showLabel
            labelTone="onBrand"
            onPress={() => router.push({ pathname: "/help", params: { phone } })}
          />
        }
      />
    </Screen>
  );
}
