import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useTranslations } from "use-intl";
import { ChooseCode } from "@/components/choose-code";
import { Button, Header, Screen } from "@/components/ui";
import { api, errorText } from "@/lib/api";

/** Offered after an invitation. Without a code, a lost phone means asking again. */
export default function ChooseCodeScreen() {
  const common = useTranslations("Common");
  const errors = useTranslations("Errors");
  const router = useRouter();
  const queryClient = useQueryClient();
  const leave = () => (router.canGoBack() ? router.back() : router.replace("/"));

  const save = useMutation({
    mutationFn: (pin: string) => api("/user/pin", { method: "POST", body: { pin } }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["user"] });
      leave();
    },
  });

  return (
    <Screen
      tone="brand"
      header={<Header tone="brand" />}
      footer={<Button label={common("later")} icon="next" tone="soft" onPress={leave} />}
    >
      <StatusBar style="light" />
      <ChooseCode
        busy={save.isPending}
        error={save.isError ? errorText(save.error, errors) : null}
        onChosen={(pin) => save.mutate(pin)}
      />
    </Screen>
  );
}
