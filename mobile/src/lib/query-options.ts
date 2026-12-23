import { queryOptions } from "@tanstack/react-query";
import { api } from "./api";
import type { FamilyTree, TreeDetail, User } from "./types";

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

export const userQuery = queryOptions({
  queryKey: ["user"],
  queryFn: ({ signal }) => api<User>("/user", { signal }),
});

/** Requests waiting for the head of this family; 0 for anyone else. */
export const pendingCount = (tree: FamilyTree | undefined) =>
  (tree?.pending_proposals_count ?? 0) + (tree?.pending_access_requests_count ?? 0);
