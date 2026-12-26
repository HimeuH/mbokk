import { useQuery } from "@tanstack/react-query";
import { createContext, use, useEffect, useMemo, useState, type ReactNode } from "react";
import { treesQuery } from "./query-options";
import { readItem, writeItem } from "./storage";
import type { FamilyTree } from "./types";

const KEY = "mbokk_family";

interface CurrentFamily {
  trees: ReturnType<typeof useQuery<FamilyTree[]>>;
  tree: FamilyTree | undefined;
  choose: (slug: string) => void;
}

const FamilyContext = createContext<CurrentFamily | null>(null);

/** Most people have one family; whoever has several stays in the last one opened. */
export function CurrentFamilyProvider({ children }: { children: ReactNode }) {
  const trees = useQuery(treesQuery);
  const [slug, setSlug] = useState<string | null>(null);

  useEffect(() => {
    readItem(KEY)
      .catch(() => null)
      .then((saved) => setSlug((current) => current ?? saved));
  }, []);

  const value = useMemo(
    () => ({
      trees,
      tree: trees.data?.find((tree) => tree.slug === slug) ?? trees.data?.[0],
      choose: (next: string) => {
        setSlug(next);
        void writeItem(KEY, next).catch(() => undefined);
      },
    }),
    [trees, slug],
  );
  return <FamilyContext value={value}>{children}</FamilyContext>;
}

export function useCurrentFamily(): CurrentFamily {
  const value = use(FamilyContext);
  if (!value) throw new Error("useCurrentFamily outside CurrentFamilyProvider");
  return value;
}
