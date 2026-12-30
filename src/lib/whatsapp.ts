export function formatIndianWhatsAppDigits(phone: string): string {
  const digits = String(phone || "").replace(/\D/g, "");
  if (digits.length === 10) return `91${digits}`;
  if (digits.length === 12 && digits.startsWith("91")) return digits;
  return digits;
}

export function buildWhatsAppDeepLink(phone: string, message: string): string {
  const target = formatIndianWhatsAppDigits(phone);
  return `https://wa.me/${target}?text=${encodeURIComponent(message)}`;
}

export function openWhatsAppChat(phone: string, message: string): void {
  if (typeof window === "undefined") return;
  const url = buildWhatsAppDeepLink(phone, message);
  window.open(url, "_blank", "noopener,noreferrer");
}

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

export function buildInternalMarksWhatsAppText(input: {
  parentName: string;
  studentName: string;
  batchName: string;
  semester?: string;
  examName: string;
  subject: string;
  obtainedMarks: number | null;
  maxMarks: number;
  passingMarks: number;
  absent: boolean;
  examDateFormatted: string;
  teacherName: string;
  instituteName: string;
}): string {
  const scoreLine = input.absent
    ? "ABSENT"
    : `${input.obtainedMarks ?? 0} / ${input.maxMarks} (${Math.round(((input.obtainedMarks ?? 0) / Math.max(1, input.maxMarks)) * 100)}%)`;
  const resultLabel = input.absent
    ? "Absent"
    : Number(input.obtainedMarks ?? 0) >= Number(input.passingMarks ?? 0)
      ? "Pass"
      : "Needs Improvement";

  const lines = [
    `*Internal Marks Report — ${input.instituteName || "ShikshaPay College"}*`,
    `Namaste ${input.parentName || "Parent"} ji,`,
    `${input.examName} (${input.subject}) has been completed. Here are ${input.studentName}'s internal marks:`,
    ``,
    `• Class / Batch: ${input.batchName}`,
  ];

  if (input.semester?.trim()) {
    lines.push(`• Semester: ${input.semester.trim()}`);
  }

  lines.push(
    `• Subject: ${input.subject}`,
    `• Marks Obtained: ${scoreLine}`,
    `• Status: ${resultLabel}`,
    `• Exam Date: ${input.examDateFormatted}`,
    ``,
    `Regards, ${input.teacherName || "Faculty"} — ${input.instituteName || "College"}`
  );

  return lines.join("\n");
}
