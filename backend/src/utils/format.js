export function getTodayISO() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function daysAgoISO(days) {
  const d = new Date();
  d.setDate(d.getDate() - days);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export function formatIndianDate(dateStr) {
  if (!dateStr || dateStr === "-") return "—";
  const parsed = new Date(dateStr);
  if (Number.isNaN(parsed.getTime())) return dateStr;
  return parsed.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

export function getDefaultBillingMonth(academicYear) {
  const now = new Date();
  const currentYear = now.getFullYear();
  const parsedYear = Number(academicYear);
  if (Number.isFinite(parsedYear) && parsedYear !== currentYear) {
    return `January ${parsedYear}`;
  }
  return now.toLocaleDateString("en-IN", { month: "long", year: "numeric" });
}
