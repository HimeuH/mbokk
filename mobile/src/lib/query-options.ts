import { queryOptions } from "@tanstack/react-query";
import { api } from "./api";
import type { FamilyTree, TreeDetail } from "./types";

// Every cached read goes through here, so writes know what to refresh.
export const treesQuery = queryOptions({
  queryKey: ["trees"],
  queryFn: ({ signal }) => api<FamilyTree[]>("/trees", { signal }),
});

export const familyQuery = (slug: string | undefined) =>
  queryOptions({
    queryKey: ["family", slug],
    queryFn: ({ signal }) => api<TreeDetail>(`/trees/${slug}`, { signal }),
    enabled: !!slug,
  });
