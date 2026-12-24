import { PaymentMethod } from "@/types";

export type UpiAppId = "phonepe" | "gpay" | "paytm" | "bhim";

export interface UpiAppOption {
  id: UpiAppId;
  name: string;
  shortLabel: string;
  paymentMethod: PaymentMethod;
  defaultSuffix: string;
  handles: string[];
  badgeClass: string;
}

export const UPI_APP_OPTIONS: UpiAppOption[] = [
  {
    id: "phonepe",
    name: "PhonePe",
    shortLabel: "PhonePe UPI",
    paymentMethod: "PhonePe UPI",
    defaultSuffix: "@ybl",
    handles: ["@ybl", "@ibl", "@axl"],
    badgeClass: "bg-purple-50 text-purple-700 border-purple-200",
  },
  {
    id: "gpay",
    name: "Google Pay (GPay)",
    shortLabel: "GPay UPI",
    paymentMethod: "Google Pay UPI",
    defaultSuffix: "@okicici",
    handles: ["@okicici", "@oksbi", "@okaxis", "@okhdfcbank"],
    badgeClass: "bg-sky-50 text-sky-700 border-sky-200",
  },
  {
    id: "paytm",
    name: "Paytm UPI",
    shortLabel: "Paytm",
    paymentMethod: "UPI Manual",
    defaultSuffix: "@paytm",
    handles: ["@paytm", "@ptyes"],
    badgeClass: "bg-cyan-50 text-cyan-700 border-cyan-200",
  },
  {
    id: "bhim",
    name: "BHIM / Any UPI",
    shortLabel: "BHIM UPI",
    paymentMethod: "UPI Manual",
    defaultSuffix: "@upi",
    handles: ["@upi"],
    badgeClass: "bg-teal-50 text-teal-700 border-teal-200",
  },
];

export interface UpiIntentParams {
  payeeUpiId: string;
  payeeName: string;
  amount: number;
  note: string;
  transactionRef: string;
}

const APP_SCHEMES: Record<UpiAppId, string> = {
  phonepe: "phonepe://pay",
  gpay: "tez://upi/pay",
  paytm: "paytmmp://pay",
  bhim: "upi://pay",
};

/** Builds an NPCI-compliant query string and returns app-specific and universal UPI deep links. */
export function buildUpiLinks(params: UpiIntentParams): {
  universal: string;
  phonepe: string;
  gpay: string;
  byApp: Record<UpiAppId, string>;
} {
  const query = new URLSearchParams({
    pa: params.payeeUpiId.trim(),
    pn: params.payeeName.trim().slice(0, 60) || "ShikshaPay Tuition",
    am: Math.max(1, params.amount).toFixed(2),
    cu: "INR",
    tn: params.note.trim().slice(0, 80) || "Tuition Fee",
    tr: params.transactionRef.trim().slice(0, 35),
  }).toString();

  const byApp: Record<UpiAppId, string> = {
    phonepe: `${APP_SCHEMES.phonepe}?${query}`,
    gpay: `${APP_SCHEMES.gpay}?${query}`,
    paytm: `${APP_SCHEMES.paytm}?${query}`,
    bhim: `${APP_SCHEMES.bhim}?${query}`,
  };

  return {
    universal: `upi://pay?${query}`,
    phonepe: byApp.phonepe,
    gpay: byApp.gpay,
    byApp,
  };
}

export function normalizeUpiInput(value: string): string {
  const trimmed = value.trim();
  const digitsOnly = trimmed.replace(/[\s-]+/g, "");
  if (/^\+?91\d{10}$/.test(digitsOnly)) {
    return digitsOnly.replace(/^\+?91/, "");
  }
  if (/^\d{8,12}$/.test(digitsOnly)) {
    return digitsOnly;
  }
  return trimmed;
}

export function isValidUpiId(upiId: string): boolean {
  return /^[^\s@]+@[^\s@]+$/.test(upiId.trim());
}

export function isValidUpiNumber(upiNumber: string): boolean {
  const normalized = normalizeUpiInput(upiNumber);
  return /^\d{8,12}$/.test(normalized);
}

export function isValidUpiIdentifier(value: string): boolean {
  return isValidUpiId(value) || isValidUpiNumber(value);
}

export function isValidUtr(utr: string): boolean {
  return /^[A-Za-z0-9/_-]{8,35}$/.test(utr.trim());
}
