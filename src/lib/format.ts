export function formatINR(amount: number): string {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(amount);
}

export function formatIndianDate(dateStr: string): string {
  if (!dateStr || dateStr === "-") return "—";
  const parsed = new Date(dateStr);
  if (Number.isNaN(parsed.getTime())) return dateStr;
  return parsed.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

export function formatIndianDateTime(isoStr: string): string {
  const parsed = new Date(isoStr);
  if (Number.isNaN(parsed.getTime())) return isoStr;
  return parsed.toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  });
}

export function formatOrdinalDay(day: number): string {
  const mod100 = day % 100;
  if (mod100 >= 11 && mod100 <= 13) return `${day}th`;
  switch (day % 10) {
    case 1:
      return `${day}st`;
    case 2:
      return `${day}nd`;
    case 3:
      return `${day}rd`;
    default:
      return `${day}th`;
  }
}

export function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export function getTodayISO(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function getActiveBillingMonth(
  settings?: { academicYear?: string; currentBillingMonth?: string },
  payments?: { billingMonth: string }[]
): string {
  if (settings?.currentBillingMonth?.trim()) {
    return settings.currentBillingMonth.trim();
  }
  if (payments && payments.length > 0 && payments[0].billingMonth) {
    return payments[0].billingMonth;
  }
  const yr = settings?.academicYear || String(new Date().getFullYear());
  return `January ${yr}`;
}

export function exportToCSV(filename: string, headers: string[], rows: (string | number)[][]): void {
  const escapeCell = (cell: string | number) => {
    const str = String(cell ?? "");
    if (str.includes(",") || str.includes('"') || str.includes("\n")) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };
  const csvContent = [headers.map(escapeCell).join(","), ...rows.map((r) => r.map(escapeCell).join(","))].join("\n");
  const blob = new Blob(["\uFEFF" + csvContent], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function getBatchYear(
  batch?: { academicYear?: string },
  fallbackYear?: string
): string {
  return batch?.academicYear?.trim() || fallbackYear?.trim() || String(new Date().getFullYear());
}

export const SEMESTER_OPTIONS = [
  "1st Sem",
  "2nd Sem",
  "3rd Sem",
  "4th Sem",
  "5th Sem",
  "6th Sem",
] as const;

export const INTERNAL_EXAM_OPTIONS = [
  "1st Internal",
  "2nd Internal",
  "3rd Internal",
  "4th Internal",
  "5th Internal",
] as const;

export const EXTRA_EXAM_OPTIONS = ["Lab Internal", "Model Exam"] as const;

export function formatBatchLabel(
  batch: { name: string; academicYear?: string; semester?: string },
  fallbackYear?: string
): string {
  const year = getBatchYear(batch, fallbackYear);
  const base = batch.semester?.trim() ? `${batch.name} • ${batch.semester.trim()}` : batch.name;
  return base.includes(`(${year})`) ? base : `${base} (${year})`;
}
