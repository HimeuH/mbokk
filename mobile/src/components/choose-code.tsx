import { useState } from "react";
import { useTranslations } from "use-intl";
import { CodePad } from "./code-pad";

/** Choosing a code, typed twice: there is no way to change it later. */
export function ChooseCode({ busy, error, onChosen }: { busy?: boolean; error?: string | null; onChosen: (code: string) => void }) {
  const t = useTranslations("Code");
  const [first, setFirst] = useState<string | null>(null);
  const [differs, setDiffers] = useState(false);

  return (
    <CodePad
      key={first === null ? "first" : "second"}
      title={first === null ? t("choose") : t("again")}
      body={first === null ? t("chooseBody") : undefined}
      busy={busy}
      error={differs ? t("mismatch") : error}
      onCode={(code) => {
        if (first === null) {
          setDiffers(false);
          setFirst(code);
          return;
        }
        setFirst(null);
        setDiffers(code !== first);
        if (code === first) onChosen(code);
      }}
    />
  );
}
