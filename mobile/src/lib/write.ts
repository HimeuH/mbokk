import { useQueryClient } from "@tanstack/react-query";
import { photoPart } from "./photo";
import type { EditProposal } from "./types";

/** A contributor's change comes back as a request the family must accept. */
export function isProposal(result: unknown): result is EditProposal {
  return !!result && typeof result === "object" && "target_type" in result;
}

export type Fields = Record<string, string | number | boolean | null | undefined>;

/** JSON when it can be; a form only when there is a photo to send. */
export async function personBody(fields: Fields, photo?: string | null): Promise<FormData | Fields> {
  if (!photo) return fields;
  const form = new FormData();
  for (const [key, value] of Object.entries(fields)) {
    if (value === undefined) continue;
    form.append(key, typeof value === "boolean" ? (value ? "1" : "0") : String(value ?? ""));
  }
  form.append("photo", await photoPart(photo), "photo.jpg");
  return form;
}

/** After any change: everything that shows people is read again. */
export function useRefresh() {
  const queryClient = useQueryClient();
  return () =>
    Promise.all(
      ["family", "person", "relationships", "trees", "proposals"].map((key) =>
        queryClient.invalidateQueries({ queryKey: [key] }),
      ),
    );
}
