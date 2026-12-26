/** Opens WhatsApp with the message ready. The person sends it themselves. */
export function whatsappUrl(phone: string, message: string): string {
  // wa.me wants the number as bare digits, country code first.
  return `https://wa.me/${phone.replace(/\D/g, "")}?text=${encodeURIComponent(message)}`;
}
