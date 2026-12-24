import { AttendanceRecord } from "@/types";
import { getTodayISO } from "@/lib/format";

export interface StudentAttendanceStats {
  total: number;
  attended: number;
  absent: number;
  percentage: number | null;
  firstClassDate: string | null;
  lastClassDate: string | null;
}

export function getMonthKey(dateStr: string): string {
  return dateStr.slice(0, 7);
}

export function formatMonthLabel(monthKey: string): string {
  if (!monthKey || monthKey === "all") return "From 1st Class (All Time)";
  const parts = monthKey.split("-");
  if (parts.length !== 2) return monthKey;
  const year = Number(parts[0]);
  const month = Number(parts[1]);
  if (!Number.isFinite(year) || !Number.isFinite(month) || month < 1 || month > 12) {
    return monthKey;
  }
  const date = new Date(year, month - 1, 1);
  return date.toLocaleDateString("en-IN", {
    month: "long",
    year: "numeric",
  });
}

export function getAvailableAttendanceMonths(attendance: AttendanceRecord[]): string[] {
  const keys = new Set<string>([getTodayISO().slice(0, 7)]);
  attendance.forEach((rec) => {
    if (rec.date && rec.date.length >= 7) {
      keys.add(getMonthKey(rec.date));
    }
  });
  return Array.from(keys).sort((a, b) => (a < b ? 1 : -1));
}

export function computeStudentAttendanceStats(
  studentId: string,
  attendance: AttendanceRecord[],
  options?: {
    monthKey?: string;
    fromDate?: string;
    toDate?: string;
  }
): StudentAttendanceStats {
  const monthKey = options?.monthKey;
  const fromDate = options?.fromDate;
  const toDate = options?.toDate;

  let attended = 0;
  let absent = 0;
  let firstClassDate: string | null = null;
  let lastClassDate: string | null = null;

  for (const rec of attendance) {
    if (rec.studentId !== studentId) continue;
    if (monthKey && monthKey !== "all" && getMonthKey(rec.date) !== monthKey) continue;
    if (fromDate && rec.date < fromDate) continue;
    if (toDate && rec.date > toDate) continue;
    if (rec.status === "Present") attended += 1;
    else if (rec.status === "Absent") absent += 1;

    if (!firstClassDate || rec.date < firstClassDate) firstClassDate = rec.date;
    if (!lastClassDate || rec.date > lastClassDate) lastClassDate = rec.date;
  }

  const total = attended + absent;
  const percentage = total > 0 ? Math.round((attended / total) * 100) : null;

  return { total, attended, absent, percentage, firstClassDate, lastClassDate };
}

/** Projects cumulative stats from 1st class including a pending toggle on `targetDate`. */
export function computeProjectedCumulativeStats(
  studentId: string,
  attendance: AttendanceRecord[],
  targetDate: string,
  targetStatus: "Present" | "Absent"
): StudentAttendanceStats {
  const withoutTargetDate = attendance.filter(
    (rec) => !(rec.studentId === studentId && rec.date === targetDate)
  );
  const projectedRecord: AttendanceRecord = {
    id: `proj-${targetDate}-${studentId}`,
    date: targetDate,
    batchId: "",
    studentId,
    status: targetStatus,
    markedAt: "",
  };
  return computeStudentAttendanceStats(studentId, [...withoutTargetDate, projectedRecord], {
    monthKey: "all",
  });
}

export function buildAbsentAlertMessage(input: {
  parentName: string;
  studentName: string;
  batchName: string;
  dateLabel: string;
  timing: string;
  instituteName: string;
  percentage: number | null;
  attended: number;
  total: number;
}): string {
  const pct = input.percentage ?? 0;
  const total = input.total > 0 ? input.total : 1;
  return `Namaste ${input.parentName} ji,\nYour son/daughter ${input.studentName} is ABSENT today for ${input.batchName} on ${input.dateLabel} (${input.timing}) at ${input.instituteName}.\nHis/her attendance percentage from 1st class is ${pct}% (${input.attended}/${total} classes attended).`;
}

export function getAttendancePercentageTone(
  percentage: number | null
): "emerald" | "amber" | "rose" | "slate" {
  if (percentage === null) return "slate";
  if (percentage >= 75) return "emerald";
  if (percentage >= 60) return "amber";
  return "rose";
}

const BAR_COLOR_MAP: Record<"emerald" | "amber" | "rose" | "slate", string> = {
  emerald: "bg-emerald-500",
  amber: "bg-amber-500",
  rose: "bg-rose-500",
  slate: "bg-slate-300",
};

export function getAttendanceBarColor(percentage: number | null): string {
  return BAR_COLOR_MAP[getAttendancePercentageTone(percentage)];
}
