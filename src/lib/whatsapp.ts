/** Normalizes Indian mobile numbers to `91XXXXXXXXXX` for WhatsApp `wa.me` links. */
export function formatIndianWhatsAppDigits(phone: string): string {
  const digits = String(phone || "").replace(/\D/g, "");
  if (digits.length === 10) return `91${digits}`;
  if (digits.length === 12 && digits.startsWith("91")) return digits;
  return digits;
}

/** Builds an official Click-to-Chat `wa.me` URL with pre-filled text. */
export function buildWhatsAppDeepLink(phone: string, message: string): string {
  const target = formatIndianWhatsAppDigits(phone);
  return `https://wa.me/${target}?text=${encodeURIComponent(message)}`;
}

/** Opens WhatsApp / WhatsApp Web directly with the pre-filled message. */
export function openWhatsAppChat(phone: string, message: string): void {
  if (typeof window === "undefined") return;
  const url = buildWhatsAppDeepLink(phone, message);
  window.open(url, "_blank", "noopener,noreferrer");
}
