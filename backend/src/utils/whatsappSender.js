import { WhatsAppLogModel } from "../models/index.js";
import { formatIndianDate } from "./format.js";

const TEMPLATE_ENV_KEYS = {
  "Student Absent Alert": "WHATSAPP_TEMPLATE_ABSENT",
  "Fee Reminder": "WHATSAPP_TEMPLATE_REMINDER",
  "Payment Confirmation": "WHATSAPP_TEMPLATE_PAYMENT",
  "AutoPay Mandate Link": "WHATSAPP_TEMPLATE_AUTOPAY",
  "Internal Marks Report": "WHATSAPP_TEMPLATE_MARKS",
};

export function buildPaymentReceiptMessage({ student, payment, settings, payerUpi }) {
  const amountText = `₹${Number(payment.amount || 0).toLocaleString("en-IN")}`;
  const paidDate = formatIndianDate(payment.paymentDate);
  const payerNote = payerUpi ? ` (${payerUpi})` : "";

  const lines = [
    `*Payment Receipt — ${settings.instituteName}*`,
    `Namaste ${student.parentName} ji,`,
    `We have received your tuition fee payment. Here are your receipt details:`,
    ``,
    `• Receipt No: ${payment.receiptNo}`,
    `• Student: ${student.name}`,
    `• Billing Month: ${payment.billingMonth}`,
    `• Amount Paid: ${amountText}`,
    `• Mode: ${payment.method}${payerNote}`,
    `• Date: ${paidDate}`,
  ];

  if (payment.transactionRef) {
    lines.push(`• Ref / UTR: ${payment.transactionRef}`);
  }

  lines.push(``, `Thank you! — ${settings.instituteName}`);
  return lines.join("\n");
}

export function buildSubscriptionReceiptMessage({
  teacherName,
  instituteName,
  planName,
  amount,
  receiptNo,
  paymentDate,
  renewalDate,
  method,
  transactionRef,
}) {
  const amountText = `₹${Number(amount || 0).toLocaleString("en-IN")}`;
  const paidDateText = formatIndianDate(paymentDate);
  const renewalDateText = formatIndianDate(renewalDate);

  const lines = [
    `*Subscription Payment Receipt — ShikshaPay*`,
    `Namaste ${teacherName} ji,`,
    `Your ${planName} subscription is now ACTIVE! Here are your receipt details:`,
    ``,
    `• Receipt No: ${receiptNo}`,
    `• Plan: ${planName}`,
    `• Institute: ${instituteName || "ShikshaPay Workspace"}`,
    `• Amount Paid: ${amountText}`,
    `• Payment Mode: ${method || "PhonePe QR"}`,
    `• Payment Date: ${paidDateText}`,
    `• Valid Until: ${renewalDateText}`,
  ];

  if (transactionRef) {
    lines.push(`• Ref / UTR: ${transactionRef}`);
  }

  lines.push(``, `Thank you for choosing ShikshaPay!`);
  return lines.join("\n");
}

export function buildInternalMarksMessage({
  parentName,
  studentName,
  batchName,
  semester,
  examName,
  subject,
  obtainedMarks,
  maxMarks,
  passingMarks,
  absent,
  examDate,
  teacherName,
  instituteName,
}) {
  const dateLabel = formatIndianDate(examDate);
  const scoreLine = absent
    ? "ABSENT"
    : `${obtainedMarks ?? 0} / ${maxMarks} (${Math.round(((obtainedMarks ?? 0) / Math.max(1, maxMarks)) * 100)}%)`;
  const resultLabel = absent
    ? "Absent"
    : Number(obtainedMarks ?? 0) >= Number(passingMarks ?? 0)
      ? "Pass"
      : "Needs Improvement";

  const lines = [
    `*Internal Marks Report — ${instituteName || "ShikshaPay College"}*`,
    `Namaste ${parentName || "Parent"} ji,`,
    `${examName} (${subject}) has been completed. Here are ${studentName}'s internal marks:`,
    ``,
    `• Class / Batch: ${batchName}`,
    ...(semester && String(semester).trim() ? [`• Semester: ${String(semester).trim()}`] : []),
    `• Subject: ${subject}`,
    `• Marks Obtained: ${scoreLine}`,
    `• Status: ${resultLabel}`,
    `• Exam Date: ${dateLabel}`,
    ``,
    `Regards, ${teacherName || "Faculty"} — ${instituteName || "College"}`,
  ];

  return lines.join("\n");
}

export function getWhatsAppConfig() {
  const phoneNumberId = (process.env.WHATSAPP_PHONE_NUMBER_ID || "").trim();
  const accessToken = (process.env.WHATSAPP_ACCESS_TOKEN || "").trim();
  const apiVersion = (process.env.WHATSAPP_API_VERSION || "v21.0").trim();
  const verifyToken = (process.env.WHATSAPP_WEBHOOK_VERIFY_TOKEN || "").trim();
  const templateLanguage = (process.env.WHATSAPP_TEMPLATE_LANG || "en").trim();

  return {
    phoneNumberId,
    accessToken,
    apiVersion,
    verifyToken,
    templateLanguage,
    cloudApiConfigured: Boolean(phoneNumberId && accessToken),
  };
}

export function formatIndianWhatsAppNumber(phone) {
  const digits = String(phone || "").replace(/\D/g, "");
  if (digits.length === 10) return `91${digits}`;
  if (digits.length === 12 && digits.startsWith("91")) return digits;
  return digits;
}

export async function sendWhatsAppMessage({ toPhone, body, messageType, templateParams = [] }) {
  const cfg = getWhatsAppConfig();
  if (!cfg.cloudApiConfigured) {
    return {
      provider: "simulated",
      status: "Delivered",
    };
  }

  const recipient = formatIndianWhatsAppNumber(toPhone);
  if (!recipient || recipient.length < 10) {
    return {
      provider: "meta-cloud",
      status: "Failed",
      errorDetail: "Invalid recipient phone number.",
    };
  }

  const templateEnvKey = TEMPLATE_ENV_KEYS[messageType];
  const templateName = templateEnvKey ? (process.env[templateEnvKey] || "").trim() : "";

  const payload = templateName
    ? {
      messaging_product: "whatsapp",
      recipient_type: "individual",
      to: recipient,
      type: "template",
      template: {
        name: templateName,
        language: { code: cfg.templateLanguage },
        ...(templateParams.length > 0
          ? {
            components: [
              {
                type: "body",
                parameters: templateParams.map((text) => ({
                  type: "text",
                  text: String(text),
                })),
              },
            ],
          }
          : {}),
      },
    }
    : {
      messaging_product: "whatsapp",
      recipient_type: "individual",
      to: recipient,
      type: "text",
      text: {
        preview_url: false,
        body,
      },
    };

  try {
    const endpoint = `https://graph.facebook.com/${cfg.apiVersion}/${cfg.phoneNumberId}/messages`;
    const res = await fetch(endpoint, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${cfg.accessToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(payload),
    });

    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      const apiErr = data?.error?.message || `Meta WhatsApp API error (${res.status})`;
      console.warn("[ShikshaPay WhatsApp Cloud API Error]", apiErr);
      return {
        provider: "meta-cloud",
        status: "Failed",
        errorDetail: apiErr,
      };
    }

    const providerMessageId = data?.messages?.[0]?.id;
    return {
      provider: "meta-cloud",
      status: "Sent",
      ...(providerMessageId ? { providerMessageId } : {}),
    };
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Network error calling WhatsApp Cloud API";
    console.warn("[ShikshaPay WhatsApp Cloud API Error]", msg);
    return {
      provider: "meta-cloud",
      status: "Failed",
      errorDetail: msg,
    };
  }
}

export async function createAndSendWhatsAppLog({
  id,
  ownerId,
  studentId,
  parentName,
  parentPhone,
  messageType,
  content,
  timestamp = new Date().toISOString(),
  templateParams = [],
}) {
  const delivery = await sendWhatsAppMessage({
    toPhone: parentPhone,
    body: content,
    messageType,
    templateParams,
  });

  const doc = await WhatsAppLogModel.create({
    id,
    ...(ownerId ? { ownerId } : {}),
    studentId,
    parentName,
    parentPhone,
    messageType,
    content,
    timestamp,
    ...delivery,
  });

  return doc.toJSON();
}
