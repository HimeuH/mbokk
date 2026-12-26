import { useQueryClient } from "@tanstack/react-query";
import { createContext, use, useCallback, useEffect, useMemo, useState, type ReactNode } from "react";
import { setApiExpired, setApiToken } from "./api";
import { readItem, writeItem } from "./storage";

const KEY = "mbokk_token";

interface Session {
  /** undefined while the saved token is being read. */
  token: string | null | undefined;
  signIn: (token: string) => Promise<void>;
  signOut: () => Promise<void>;
}

const SessionContext = createContext<Session | null>(null);

export function SessionProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const [token, setToken] = useState<string | null>();

  const change = useCallback(
    async (next: string | null) => {
      // One phone can be shared: never show the previous person's families.
      queryClient.clear();
      setApiToken(next);
      setToken(next);
      await writeItem(KEY, next);
    },
    [queryClient],
  );

  useEffect(() => {
    readItem(KEY)
      .catch(() => null)
      .then((saved) => {
        setApiToken(saved);
        setToken(saved);
      });
  }, []);

  useEffect(() => {
    setApiExpired(() => void change(null));
    return () => setApiExpired(null);
  }, [change]);

  const session = useMemo(
    () => ({ token, signIn: (next: string) => change(next), signOut: () => change(null) }),
    [token, change],
  );

  return <SessionContext value={session}>{children}</SessionContext>;
}

export function useSession(): Session {
  const session = use(SessionContext);
  if (!session) throw new Error("useSession outside SessionProvider");
  return session;
}
