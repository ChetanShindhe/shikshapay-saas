import { Batch, TimetableEntry, Weekday } from "@/types";

export const WEEKDAYS_MON_SAT: Weekday[] = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
export const ALL_WEEKDAYS: Weekday[] = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

export const WEEKDAY_LABELS: Record<Weekday, string> = {
  Mon: "Monday",
  Tue: "Tuesday",
  Wed: "Wednesday",
  Thu: "Thursday",
  Fri: "Friday",
  Sat: "Saturday",
  Sun: "Sunday",
};

/** Returns configured weekdays for a batch, falling back cleanly for legacy MongoDB docs. */
export function getBatchWeekdays(batch: Batch, fallbackIndex = 0): Weekday[] {
  if (Array.isArray(batch.days) && batch.days.length > 0) {
    return batch.days;
  }
  return fallbackIndex % 2 === 0
    ? ["Mon", "Wed", "Fri", "Sat"]
    : ["Mon", "Tue", "Thu", "Sat"];
}

/** Parses start time like "7:30 AM – 9:00 AM" or "4:15 PM - 5:30 PM" to minutes from midnight. */
export function parseTimingStartMinutes(timing: string): number {
  const match = timing.match(/(\d{1,2})(?::(\d{2}))?\s*(AM|PM)/i);
  if (!match) return 24 * 60;
  let hours = Number(match[1]);
  const minutes = Number(match[2] ?? "0");
  const meridiem = match[3].toUpperCase();
  if (meridiem === "PM" && hours !== 12) hours += 12;
  if (meridiem === "AM" && hours === 12) hours = 0;
  return hours * 60 + minutes;
}

export interface TimetableRow {
  timing: string;
  startMinutes: number;
  byDay: Record<Weekday, Batch[]>;
}

/** Groups batches into chronologically sorted time-slot rows across weekdays. */
export function buildTimetableRows(batches: Batch[]): TimetableRow[] {
  const slotMap = new Map<string, TimetableRow>();

  batches.forEach((batch, idx) => {
    const timingKey = batch.timing.trim() || "Schedule TBD";
    if (!slotMap.has(timingKey)) {
      slotMap.set(timingKey, {
        timing: timingKey,
        startMinutes: parseTimingStartMinutes(timingKey),
        byDay: {
          Mon: [],
          Tue: [],
          Wed: [],
          Thu: [],
          Fri: [],
          Sat: [],
          Sun: [],
        },
      });
    }
    const row = slotMap.get(timingKey)!;
    const days = getBatchWeekdays(batch, idx);
    days.forEach((day) => {
      if (row.byDay[day]) {
        row.byDay[day].push(batch);
      }
    });
  });

  return Array.from(slotMap.values()).sort((a, b) => a.startMinutes - b.startMinutes);
}

export interface ManualTimetableRow {
  timeSlot: string;
  startMinutes: number;
  byDay: Record<Weekday, TimetableEntry[]>;
}

/** Groups manually created timetable entries into chronologically sorted time-slot rows. */
export function buildManualTimetableRows(entries: TimetableEntry[]): ManualTimetableRow[] {
  const slotMap = new Map<string, ManualTimetableRow>();

  entries.forEach((entry) => {
    const timingKey = entry.timeSlot.trim() || "Schedule TBD";
    if (!slotMap.has(timingKey)) {
      slotMap.set(timingKey, {
        timeSlot: timingKey,
        startMinutes: parseTimingStartMinutes(timingKey),
        byDay: {
          Mon: [],
          Tue: [],
          Wed: [],
          Thu: [],
          Fri: [],
          Sat: [],
          Sun: [],
        },
      });
    }
    const row = slotMap.get(timingKey)!;
    if (row.byDay[entry.day]) {
      row.byDay[entry.day].push(entry);
    }
  });

  return Array.from(slotMap.values()).sort((a, b) => a.startMinutes - b.startMinutes);
}

export function formatTime12h(hhmm: string): string {
  const match = hhmm.match(/^(\d{2}):(\d{2})$/);
  if (!match) return "";
  let hours = Number(match[1]);
  const minutes = match[2];
  const meridiem = hours >= 12 ? "PM" : "AM";
  hours = hours % 12 || 12;
  return `${hours}:${minutes} ${meridiem}`;
}

export function formatTimeRange12h(start24: string, end24: string): string {
  const startLabel = formatTime12h(start24);
  const endLabel = formatTime12h(end24);
  if (startLabel && endLabel) return `${startLabel} – ${endLabel}`;
  return startLabel || endLabel || "";
}

export function parseTimeRange24h(timeSlot: string): { start: string; end: string } {
  const matches = Array.from(timeSlot.matchAll(/(\d{1,2})(?::(\d{2}))?\s*(AM|PM)/gi));
  const to24 = (m?: RegExpMatchArray): string => {
    if (!m) return "";
    let hours = Number(m[1]);
    const minutes = String(m[2] ?? "00").padStart(2, "0");
    const meridiem = m[3].toUpperCase();
    if (meridiem === "PM" && hours !== 12) hours += 12;
    if (meridiem === "AM" && hours === 12) hours = 0;
    return `${String(hours).padStart(2, "0")}:${minutes}`;
  };
  return {
    start: to24(matches[0]),
    end: to24(matches[1]),
  };
}
