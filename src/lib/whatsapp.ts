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

/** Builds a formatted WhatsApp receipt message for sharing or fallback delivery. */
export function buildPaymentReceiptWhatsAppText(input: {
  instituteName: string;
  parentName: string;
  studentName: string;
  receiptNo: string;
  billingMonth: string;
  amountFormatted: string;
  paymentDateFormatted: string;
  method: string;
  transactionRef?: string;
}): string {
  const lines = [
    `*Payment Receipt — ${input.instituteName}*`,
    `Namaste ${input.parentName} ji,`,
    `Tuition fee payment received. Receipt details:`,
    ``,
    `• Receipt No: ${input.receiptNo}`,
    `• Student: ${input.studentName}`,
    `• Billing Month: ${input.billingMonth}`,
    `• Amount Paid: ${input.amountFormatted}`,
    `• Mode: ${input.method}`,
    `• Date: ${input.paymentDateFormatted}`,
  ];

  if (input.transactionRef) {
    lines.push(`• Ref / UTR: ${input.transactionRef}`);
  }

  lines.push(``, `Thank you! — ${input.instituteName}`);
  return lines.join("\n");
}

/** Builds a formatted WhatsApp receipt message for SaaS subscription payments. */
export function buildSubscriptionReceiptWhatsAppText(input: {
  teacherName: string;
  instituteName: string;
  planName: string;
  receiptNo: string;
  amountFormatted: string;
  paymentDateFormatted: string;
  renewalDateFormatted: string;
  method: string;
  transactionRef?: string;
}): string {
  const lines = [
    `*Subscription Payment Receipt — ShikshaPay*`,
    `Namaste ${input.teacherName} ji,`,
    `Your ${input.planName} subscription is now ACTIVE! Receipt details:`,
    ``,
    `• Receipt No: ${input.receiptNo}`,
    `• Plan: ${input.planName}`,
    `• Institute: ${input.instituteName}`,
    `• Amount Paid: ${input.amountFormatted}`,
    `• Payment Mode: ${input.method}`,
    `• Payment Date: ${input.paymentDateFormatted}`,
    `• Valid Until: ${input.renewalDateFormatted}`,
  ];

  if (input.transactionRef) {
    lines.push(`• Ref / UTR: ${input.transactionRef}`);
  }

  lines.push(``, `Thank you for choosing ShikshaPay!`);
  return lines.join("\n");
}
