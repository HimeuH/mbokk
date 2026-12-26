import { useQuery } from "@tanstack/react-query";
import { useMemo } from "react";
import { api } from "./api";
import { buildFamily } from "./family";
import { useCurrentFamily } from "./current-family";
import { familyQuery } from "./query-options";
import type { Person, Relationship } from "./types";

/** The family being looked at, with everyone in it and how they are linked. */
export function useFamily() {
  const { tree } = useCurrentFamily();
  const query = useQuery(familyQuery(tree?.slug));
  const family = useMemo(() => query.data && buildFamily(query.data.people, query.data.relationships), [query.data]);
  return { query, tree, family, role: query.data?.role ?? null };
}

/**
 * One person with their relatives, including those in other families. A person
 * in the open family is found there; anyone else only if they are public.
 */
export function usePerson(id: number) {
  const { family, query: familyRequest, tree } = useFamily();
  const known = family?.byId.get(id);
  const familySettled = !tree || !familyRequest.isPending;
  const profile = useQuery({
    queryKey: ["person", id],
    queryFn: ({ signal }) => api<{ person: Person; relationships: Relationship[] }>(`/people/${id}`, { signal }),
    enabled: familySettled && !known,
  });
  const links = useQuery({
    queryKey: ["relationships", id],
    queryFn: ({ signal }) => api<Relationship[]>(`/people/${id}/relationships`, { signal }),
    enabled: !!known,
  });

  const person = known ?? profile.data?.person;
  const edges = known ? links.data : profile.data?.relationships;
  const relatives = useMemo(() => {
    // Until the full list arrives, show the relatives already on the phone.
    if (!edges) return family?.relatives(id);
    const people = new Map(edges.flatMap((edge) => [edge.person, edge.related_person]).map((p) => [p.id, p]));
    return buildFamily([...people.values()], edges).relatives(id);
  }, [edges, family, id]);

  return {
    person,
    relatives,
    /** Whether the person belongs to the open family, so it can be edited there. */
    inFamily: !!known,
    isError: !person && (profile.isError || familyRequest.isError),
    error: profile.error ?? familyRequest.error,
    retry: () => {
      void familyRequest.refetch();
      if (!known) void profile.refetch();
    },
  };
}
