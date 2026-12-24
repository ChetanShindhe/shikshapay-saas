import React from "react";

type BadgeTone = "emerald" | "teal" | "amber" | "rose" | "slate" | "blue";

const TONE_MAP: Record<BadgeTone, string> = {
  emerald: "bg-emerald-50 text-emerald-700 border-emerald-200/80",
  teal: "bg-teal-50 text-teal-700 border-teal-200/80",
  amber: "bg-amber-50 text-amber-700 border-amber-200/80",
  rose: "bg-rose-50 text-rose-700 border-rose-200/80",
  slate: "bg-slate-100 text-slate-700 border-slate-200/80",
  blue: "bg-sky-50 text-sky-700 border-sky-200/80",
};

const DOT_MAP: Record<BadgeTone, string> = {
  emerald: "bg-emerald-500",
  teal: "bg-teal-500",
  amber: "bg-amber-500",
  rose: "bg-rose-500",
  slate: "bg-slate-400",
  blue: "bg-sky-500",
};

export function StatusBadge({
  label,
  tone = "slate",
  dot = true,
}: {
  label: string;
  tone?: BadgeTone;
  dot?: boolean;
}) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium whitespace-nowrap ${TONE_MAP[tone]}`}
    >
      {dot && <span className={`h-1.5 w-1.5 rounded-full ${DOT_MAP[tone]}`} />}
      {label}
    </span>
  );
}

export function getPaymentTone(status: string): BadgeTone {
  switch (status) {
    case "Paid":
    case "Success":
      return "emerald";
    case "Pending":
      return "amber";
    case "Failed":
      return "rose";
    case "Overdue":
      return "rose";
    default:
      return "slate";
  }
}

export function getAutoPayTone(status: string): BadgeTone {
  switch (status) {
    case "Active":
      return "emerald";
    case "Pending":
      return "amber";
    case "Failed":
      return "rose";
    case "Cancelled":
    case "Not Set":
      return "slate";
    default:
      return "slate";
  }
}

export function getWhatsAppTone(status: string): BadgeTone {
  switch (status) {
    case "Read":
      return "blue";
    case "Delivered":
      return "emerald";
    case "Sent":
      return "amber";
    case "Failed":
      return "rose";
    default:
      return "slate";
  }
}
