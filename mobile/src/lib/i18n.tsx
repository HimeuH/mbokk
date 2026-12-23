import type { ReactNode } from "react";
import { IntlProvider } from "use-intl";
import fr from "@/messages/fr.json";

declare module "use-intl" {
  interface AppConfig {
    Messages: typeof fr;
  }
}

/** Same ICU messages as the website (next-intl). French only for now. */
export function I18n({ children }: { children: ReactNode }) {
  return (
    <IntlProvider locale="fr" messages={fr} timeZone="Africa/Dakar">
      {children}
    </IntlProvider>
  );
}
