"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  CalendarPlus,
  Clock,
  Copy,
  Download,
  Edit3,
  Layers,
  MapPin,
  Plus,
  Trash2,
  Users,
} from "lucide-react";
import { TimetableSlotModal } from "@/components/dashboard/TimetableSlotModal";
import { ConfirmDialog } from "@/components/ui/Modal";
import { useApp } from "@/context/AppContext";
import { exportToCSV } from "@/lib/format";
import {
  ALL_WEEKDAYS,
  WEEKDAYS_MON_SAT,
  WEEKDAY_LABELS,
  buildManualTimetableRows,
  buildTimetableRows,
  getBatchWeekdays,
} from "@/lib/timetable";
import { Batch, Student, TimetableEntry, Weekday } from "@/types";

interface WeeklyTimetableProps {
  batches: Batch[];
  students: Student[];
  onSelectBatch?: (batch: Batch) => void;
  title?: string;
  subtitle?: string;
}

export function WeeklyTimetable({
  batches,
  students,
  onSelectBatch,
  title = "Weekly Timetable",
  subtitle = "Create and manage your weekly class schedule manually by day and time slot, or view your auto batch schedule.",
}: WeeklyTimetableProps) {
  const {
    timetableEntries,
    settings,
    updateSettings,
    deleteTimetableEntry,
    clearTimetableEntries,
    importBatchesToTimetable,
    showToast,
  } = useApp();

  const [mode, setMode] = useState<"manual" | "auto">(settings.timetableMode ?? "manual");
  const [teacherFilter, setTeacherFilter] = useState("all");
  const [gradeFilter, setGradeFilter] = useState("all");
  const [showSunday, setShowSunday] = useState(false);

  const [slotModalOpen, setSlotModalOpen] = useState(false);
  const [editingEntry, setEditingEntry] = useState<TimetableEntry | null>(null);
  const [modalDefaultDay, setModalDefaultDay] = useState<Weekday | undefined>(undefined);
  const [modalDefaultSlot, setModalDefaultSlot] = useState<string | undefined>(undefined);
  const [deletingEntry, setDeletingEntry] = useState<TimetableEntry | null>(null);
  const [clearConfirmOpen, setClearConfirmOpen] = useState(false);
  const [importing, setImporting] = useState(false);

  useEffect(() => {
    if (settings.timetableMode) {
      setMode(settings.timetableMode);
    }
  }, [settings.timetableMode]);

  const handleModeSwitch = (nextMode: "manual" | "auto") => {
    setMode(nextMode);
    updateSettings({ timetableMode: nextMode });
  };

  const teachers = useMemo(() => {
    const names =
      mode === "manual"
        ? timetableEntries.map((e) => e.teacherName)
        : batches.map((b) => b.teacherName);
    return Array.from(new Set(names.filter(Boolean))).sort();
  }, [mode, timetableEntries, batches]);

  const grades = useMemo(() => {
    const list =
      mode === "manual" ? timetableEntries.map((e) => e.grade) : batches.map((b) => b.grade);
    return Array.from(new Set(list.filter(Boolean))).sort();
  }, [mode, timetableEntries, batches]);

  useEffect(() => {
    if (teacherFilter !== "all" && !teachers.includes(teacherFilter)) {
      setTeacherFilter("all");
    }
    if (gradeFilter !== "all" && !grades.includes(gradeFilter)) {
      setGradeFilter("all");
    }
  }, [teachers, grades, teacherFilter, gradeFilter]);

  const filteredManualEntries = useMemo(
    () =>
      timetableEntries.filter((e) => {
        if (teacherFilter !== "all" && e.teacherName !== teacherFilter) return false;
        if (gradeFilter !== "all" && e.grade !== gradeFilter) return false;
        return true;
      }),
    [timetableEntries, teacherFilter, gradeFilter]
  );

  const filteredBatches = useMemo(
    () =>
      batches.filter((b) => {
        if (teacherFilter !== "all" && b.teacherName !== teacherFilter) return false;
        if (gradeFilter !== "all" && b.grade !== gradeFilter) return false;
        return true;
      }),
    [batches, teacherFilter, gradeFilter]
  );

  const hasSundayClass = useMemo(() => {
    if (mode === "manual") {
      return filteredManualEntries.some((e) => e.day === "Sun");
    }
    return filteredBatches.some((b, idx) => getBatchWeekdays(b, idx).includes("Sun"));
  }, [mode, filteredManualEntries, filteredBatches]);

  const columns: Weekday[] = showSunday || hasSundayClass ? ALL_WEEKDAYS : WEEKDAYS_MON_SAT;
  const manualRows = useMemo(
    () => buildManualTimetableRows(filteredManualEntries),
    [filteredManualEntries]
  );
  const autoRows = useMemo(() => buildTimetableRows(filteredBatches), [filteredBatches]);

  const studentCountsByBatch = useMemo(() => {
    const counts = new Map<string, number>();
    students.forEach((s) => {
      counts.set(s.batchId, (counts.get(s.batchId) ?? 0) + 1);
    });
    return counts;
  }, [students]);

  const batchById = useMemo(() => {
    const map = new Map<string, Batch>();
    batches.forEach((b) => map.set(b.id, b));
    return map;
  }, [batches]);

  const openAddModal = (day?: Weekday, timeSlot?: string) => {
    setEditingEntry(null);
    setModalDefaultDay(day);
    setModalDefaultSlot(timeSlot);
    setSlotModalOpen(true);
  };

  const openEditModal = (entry: TimetableEntry) => {
    setEditingEntry(entry);
    setModalDefaultDay(undefined);
    setModalDefaultSlot(undefined);
    setSlotModalOpen(true);
  };

  const handleImportFromBatches = async () => {
    setImporting(true);
    try {
      const res = await importBatchesToTimetable(false);
      if (res) {
        setMode("manual");
        updateSettings({ timetableMode: "manual" });
        showToast({
          title: res.addedCount > 0 ? "Batch schedule copied" : "Already up to date",
          description:
            res.addedCount > 0
              ? `Added ${res.addedCount} editable slot${res.addedCount === 1 ? "" : "s"} to your Manual Timetable.`
              : "All current batch slots are already present in your Manual Timetable.",
          variant: res.addedCount > 0 ? "success" : "info",
        });
      }
    } finally {
      setImporting(false);
    }
  };

  const handleExport = () => {
    const headers = ["Time Slot", ...columns.map((d) => WEEKDAY_LABELS[d])];
    if (mode === "manual") {
      const csvRows = manualRows.map((row) => [
        row.timeSlot,
        ...columns.map((day) => {
          const list = row.byDay[day];
          if (list.length === 0) return "—";
          return list
            .map((e) => `${e.title} - ${e.subject} (${e.teacherName}${e.room ? `, ${e.room}` : ""})`)
            .join("; ");
        }),
      ]);
      exportToCSV("manual-weekly-timetable.csv", headers, csvRows);
    } else {
      const csvRows = autoRows.map((row) => [
        row.timing,
        ...columns.map((day) => {
          const list = row.byDay[day];
          if (list.length === 0) return "—";
          return list.map((b) => `${b.name} (${b.teacherName})`).join("; ");
        }),
      ]);
      exportToCSV("weekly-timetable.csv", headers, csvRows);
    }
  };

  const hasActiveRows = mode === "manual" ? manualRows.length > 0 : autoRows.length > 0;

  return (
    <section className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-soft">
      {/* Header + Mode Switcher + Toolbar */}
      <div className="flex flex-col gap-4 border-b border-slate-100 p-5">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <h2 className="text-lg font-bold text-navy-900">{title}</h2>
              <div className="inline-flex rounded-xl border border-slate-200 bg-slate-100/80 p-1">
                <button
                  type="button"
                  aria-pressed={mode === "manual"}
                  onClick={() => handleModeSwitch("manual")}
                  className={`rounded-lg px-3 py-1 text-xs font-semibold transition-all ${
                    mode === "manual"
                      ? "bg-white text-teal-700 shadow-sm"
                      : "text-slate-600 hover:text-navy-900"
                  }`}
                >
                  Manual Timetable ({timetableEntries.length})
                </button>
                <button
                  type="button"
                  aria-pressed={mode === "auto"}
                  onClick={() => handleModeSwitch("auto")}
                  className={`rounded-lg px-3 py-1 text-xs font-semibold transition-all ${
                    mode === "auto"
                      ? "bg-white text-teal-700 shadow-sm"
                      : "text-slate-600 hover:text-navy-900"
                  }`}
                >
                  Auto (From Batches)
                </button>
              </div>
            </div>
            <p className="mt-1 text-xs text-slate-500">{subtitle}</p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {mode === "manual" && (
              <>
                <button
                  type="button"
                  onClick={() => openAddModal()}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-teal-600 px-3.5 py-2 text-xs font-semibold text-white shadow-sm hover:bg-teal-700"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Add Slot Manually
                </button>

                {batches.length > 0 && (
                  <button
                    type="button"
                    disabled={importing}
                    onClick={handleImportFromBatches}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-teal-200 bg-teal-50 px-3 py-2 text-xs font-semibold text-teal-800 hover:bg-teal-100 disabled:opacity-70"
                  >
                    <Copy className="h-3.5 w-3.5" />
                    {importing ? "Copying..." : "Copy from Batches"}
                  </button>
                )}

                {timetableEntries.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setClearConfirmOpen(true)}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 bg-white px-3 py-2 text-xs font-semibold text-rose-600 hover:bg-rose-50"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Clear All
                  </button>
                )}
              </>
            )}

            {hasActiveRows && (
              <button
                type="button"
                onClick={handleExport}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-navy-900 hover:bg-slate-50"
              >
                <Download className="h-3.5 w-3.5 text-teal-600" />
                Export CSV
              </button>
            )}
          </div>
        </div>

        {/* Filters */}
        <div className="flex flex-wrap items-center gap-2.5">
          <select
            value={gradeFilter}
            onChange={(e) => setGradeFilter(e.target.value)}
            aria-label="Filter timetable by class"
            className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-navy-900 outline-none focus:border-teal-500"
          >
            <option value="all">All Classes</option>
            {grades.map((g) => (
              <option key={g} value={g}>
                {g}
              </option>
            ))}
          </select>

          <select
            value={teacherFilter}
            onChange={(e) => setTeacherFilter(e.target.value)}
            aria-label="Filter timetable by teacher"
            className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-navy-900 outline-none focus:border-teal-500"
          >
            <option value="all">All Teachers</option>
            {teachers.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>

          <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-medium text-slate-700">
            <input
              type="checkbox"
              checked={showSunday || hasSundayClass}
              onChange={(e) => setShowSunday(e.target.checked)}
              className="h-3.5 w-3.5 accent-teal-600"
            />
            Include Sunday
          </label>
        </div>
      </div>

      {/* Body: Manual Timetable View vs Auto Batch View */}
      {mode === "manual" ? (
        timetableEntries.length === 0 ? (
          <div className="p-8 text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-teal-50 text-teal-600">
              <CalendarPlus className="h-6 w-6" />
            </div>
            <h3 className="mt-3 text-base font-bold text-navy-900">
              Your Manual Weekly Timetable is Ready
            </h3>
            <p className="mx-auto mt-1 max-w-md text-xs leading-relaxed text-slate-500">
              Add custom days, time slots, subjects, teachers, rooms, and weekly test sessions manually — or copy your existing batches to customize them day by day.
            </p>
            <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => openAddModal()}
                className="inline-flex items-center gap-2 rounded-xl bg-teal-600 px-4 py-2.5 text-xs font-semibold text-white shadow-sm hover:bg-teal-700"
              >
                <Plus className="h-4 w-4" />
                Add First Class Manually
              </button>
              {batches.length > 0 && (
                <button
                  type="button"
                  disabled={importing}
                  onClick={handleImportFromBatches}
                  className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-semibold text-navy-900 hover:bg-slate-50 disabled:opacity-70"
                >
                  <Copy className="h-4 w-4 text-teal-600" />
                  {importing ? "Copying Batches..." : "Copy Schedule from Batches"}
                </button>
              )}
            </div>
          </div>
        ) : manualRows.length === 0 ? (
          <div className="p-8 text-center text-sm text-slate-500">
            No manual timetable entries match the selected filters.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[780px] border-collapse text-left text-xs">
              <caption className="sr-only">Manual weekly timetable schedule</caption>
              <thead>
                <tr className="border-b border-slate-100 bg-slate-50/80 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  <th scope="col" className="w-40 px-4 py-3.5">
                    Time Slot
                  </th>
                  {columns.map((day) => (
                    <th key={day} scope="col" className="px-3 py-3.5">
                      {WEEKDAY_LABELS[day]}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {manualRows.map((row) => (
                  <tr key={row.timeSlot} className="align-top hover:bg-slate-50/30">
                    <th
                      scope="row"
                      className="whitespace-nowrap px-4 py-3.5 text-left font-semibold text-navy-900"
                    >
                      <span className="inline-flex items-center gap-1.5 rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-semibold text-navy-900">
                        <Clock className="h-3.5 w-3.5 text-teal-600" />
                        {row.timeSlot}
                      </span>
                    </th>
                    {columns.map((day) => {
                      const scheduled = row.byDay[day];
                      return (
                        <td key={day} className="px-2.5 py-3">
                          <div className="space-y-2">
                            {scheduled.map((entry) => {
                              const linkedBatch = entry.batchId
                                ? batchById.get(entry.batchId)
                                : undefined;
                              const studentCount = entry.batchId
                                ? studentCountsByBatch.get(entry.batchId)
                                : undefined;

                              return (
                                <div
                                  key={entry.id}
                                  className="rounded-xl border border-teal-200/80 bg-teal-50/50 p-2.5"
                                >
                                  <div className="flex items-start justify-between gap-1.5">
                                    {onSelectBatch && linkedBatch ? (
                                      <button
                                        type="button"
                                        onClick={() => onSelectBatch(linkedBatch)}
                                        className="text-left font-bold leading-snug text-navy-900 hover:text-teal-700 hover:underline"
                                      >
                                        {entry.title}
                                      </button>
                                    ) : (
                                      <p className="font-bold leading-snug text-navy-900">
                                        {entry.title}
                                      </p>
                                    )}

                                    <div className="flex shrink-0 items-center gap-0.5">
                                      <button
                                        type="button"
                                        onClick={() => openEditModal(entry)}
                                        aria-label={`Edit ${entry.title} on ${WEEKDAY_LABELS[day]}`}
                                        className="rounded-md p-1 text-slate-500 hover:bg-white hover:text-teal-700"
                                      >
                                        <Edit3 className="h-3 w-3" />
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => setDeletingEntry(entry)}
                                        aria-label={`Delete ${entry.title} on ${WEEKDAY_LABELS[day]}`}
                                        className="rounded-md p-1 text-slate-400 hover:bg-white hover:text-rose-600"
                                      >
                                        <Trash2 className="h-3 w-3" />
                                      </button>
                                    </div>
                                  </div>

                                  <p className="mt-0.5 text-[11px] font-medium text-teal-700">
                                    {entry.subject} • {entry.grade}
                                  </p>
                                  <p className="mt-1 truncate text-[11px] text-slate-600">
                                    {entry.teacherName}
                                  </p>

                                  {entry.room && (
                                    <p className="mt-1 inline-flex items-center gap-1 text-[10px] font-medium text-slate-600">
                                      <MapPin className="h-3 w-3 text-teal-600" />
                                      {entry.room}
                                    </p>
                                  )}

                                  {entry.notes && (
                                    <p className="mt-1 rounded-md bg-white/80 px-1.5 py-0.5 text-[10px] font-medium text-slate-700">
                                      {entry.notes}
                                    </p>
                                  )}

                                  {studentCount !== undefined && (
                                    <p className="mt-1 inline-flex items-center gap-1 text-[10px] font-semibold text-slate-600">
                                      <Users className="h-3 w-3 text-teal-600" />
                                      {studentCount} students
                                    </p>
                                  )}
                                </div>
                              );
                            })}

                            <button
                              type="button"
                              onClick={() => openAddModal(day, row.timeSlot)}
                              aria-label={`Add manual class on ${WEEKDAY_LABELS[day]} at ${row.timeSlot}`}
                              className="flex w-full items-center justify-center gap-1 rounded-lg border border-dashed border-slate-200 px-2 py-1.5 text-[11px] font-medium text-slate-400 transition-colors hover:border-teal-300 hover:bg-teal-50/40 hover:text-teal-700"
                            >
                              <Plus className="h-3 w-3" />
                              Add
                            </button>
                          </div>
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )
      ) : autoRows.length === 0 ? (
        <div className="p-8 text-center text-sm text-slate-500">
          No batches match the selected filters. Create a batch or reset filters to view the auto timetable.
        </div>
      ) : (
        <div className="overflow-x-auto">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 bg-slate-50/70 px-5 py-2.5 text-xs text-slate-600">
            <span className="inline-flex items-center gap-1.5">
              <Layers className="h-3.5 w-3.5 text-teal-600" />
              Read-only auto schedule generated from your Batches. Want to customize slots day by day?
            </span>
            <button
              type="button"
              onClick={handleImportFromBatches}
              disabled={importing}
              className="font-semibold text-teal-700 hover:underline"
            >
              {importing ? "Copying..." : "Copy into Manual Timetable →"}
            </button>
          </div>
          <table className="w-full min-w-[760px] border-collapse text-left text-xs">
            <caption className="sr-only">Auto weekly timetable generated from batches</caption>
            <thead>
              <tr className="border-b border-slate-100 bg-slate-50/80 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                <th scope="col" className="w-40 px-4 py-3.5">
                  Time Slot
                </th>
                {columns.map((day) => (
                  <th key={day} scope="col" className="px-3 py-3.5">
                    {WEEKDAY_LABELS[day]}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {autoRows.map((row) => (
                <tr key={row.timing} className="align-top hover:bg-slate-50/40">
                  <th
                    scope="row"
                    className="whitespace-nowrap px-4 py-3.5 text-left font-semibold text-navy-900"
                  >
                    <span className="inline-flex items-center gap-1.5 rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-semibold text-navy-900">
                      <Clock className="h-3.5 w-3.5 text-teal-600" />
                      {row.timing}
                    </span>
                  </th>
                  {columns.map((day) => {
                    const scheduled = row.byDay[day];
                    return (
                      <td key={day} className="px-3 py-3">
                        {scheduled.length === 0 ? (
                          <span className="block py-2 text-center text-slate-300">—</span>
                        ) : (
                          <div className="space-y-2">
                            {scheduled.map((batch) => {
                              const count = studentCountsByBatch.get(batch.id) ?? 0;
                              const cardBody = (
                                <>
                                  <p className="font-bold text-navy-900 leading-snug">
                                    {batch.name}
                                  </p>
                                  <p className="mt-0.5 text-[11px] font-medium text-teal-700">
                                    {batch.subject} • {batch.grade}
                                  </p>
                                  <p className="mt-1 truncate text-[11px] text-slate-500">
                                    {batch.teacherName}
                                  </p>
                                  <p className="mt-1 inline-flex items-center gap-1 text-[10px] font-semibold text-slate-600">
                                    <Users className="h-3 w-3 text-teal-600" />
                                    {count} students
                                  </p>
                                </>
                              );

                              return onSelectBatch ? (
                                <button
                                  key={batch.id}
                                  type="button"
                                  onClick={() => onSelectBatch(batch)}
                                  className="w-full rounded-xl border border-teal-200/80 bg-teal-50/50 p-2.5 text-left transition-colors hover:border-teal-400 hover:bg-teal-50"
                                >
                                  {cardBody}
                                </button>
                              ) : (
                                <div
                                  key={batch.id}
                                  className="rounded-xl border border-teal-200/80 bg-teal-50/50 p-2.5"
                                >
                                  {cardBody}
                                </div>
                              );
                            })}
                          </div>
                        )}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <TimetableSlotModal
        open={slotModalOpen}
        onClose={() => setSlotModalOpen(false)}
        editingEntry={editingEntry}
        defaultDay={modalDefaultDay}
        defaultTimeSlot={modalDefaultSlot}
      />

      <ConfirmDialog
        open={deletingEntry !== null}
        onClose={() => setDeletingEntry(null)}
        onConfirm={async () => {
          if (!deletingEntry) return;
          const ok = await deleteTimetableEntry(deletingEntry.id);
          if (ok) {
            showToast({
              title: "Timetable slot removed",
              description: `${deletingEntry.title} on ${WEEKDAY_LABELS[deletingEntry.day]} deleted.`,
              variant: "info",
            });
          }
        }}
        title="Delete Timetable Slot"
        message={`Remove "${deletingEntry?.title ?? "this class"}" (${deletingEntry ? WEEKDAY_LABELS[deletingEntry.day] : ""} • ${deletingEntry?.timeSlot ?? ""}) from your manual timetable?`}
        confirmLabel="Delete Slot"
        tone="danger"
      />

      <ConfirmDialog
        open={clearConfirmOpen}
        onClose={() => setClearConfirmOpen(false)}
        onConfirm={async () => {
          const ok = await clearTimetableEntries();
          if (ok) {
            showToast({
              title: "Manual timetable cleared",
              description: "All manual timetable slots were removed.",
              variant: "info",
            });
          }
        }}
        title="Clear Manual Timetable"
        message="Remove all entries from your manual weekly timetable? Your Batches will remain unchanged."
        confirmLabel="Clear All"
        tone="danger"
      />
    </section>
  );
}
