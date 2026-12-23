/** Finds the invitation in a pasted link or a whole WhatsApp message. */
export function inviteToken(text: string): string | null {
  return /\/invite\/([A-Za-z0-9]{20,})/.exec(text)?.[1] ?? null;
}
