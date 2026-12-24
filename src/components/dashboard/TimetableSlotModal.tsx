"use client";

import React, { useEffect, useId, useState } from "react";
import { CalendarPlus, Check, Clock } from "lucide-react";
import { Modal } from "@/components/ui/Modal";
import { useApp } from "@/context/AppContext";
import {
  ALL_WEEKDAYS,
  WEEKDAY_LABELS,
  formatTimeRange12h,
  parseTimeRange24h,
} from "@/lib/timetable";
import { TimetableEntry, Weekday } from "@/types";

interface TimetableSlotModalProps {
  open: boolean;
  onClose: () => void;
  editingEntry: TimetableEntry | null;
  defaultDay?: Weekday;
  defaultTimeSlot?: string;
}

const DEFAULT_DAYS: Weekday[] = ["Mon", "Wed", "Fri"];

export function TimetableSlotModal({
  open,
  onClose,
  editingEntry,
  defaultDay,
  defaultTimeSlot,
}: TimetableSlotModalProps) {
  const { batches, settings, addTimetableEntries, updateTimetableEntry, showToast } = useApp();
  const baseId = useId();

  const [selectedDays, setSelectedDays] = useState<Weekday[]>(DEFAULT_DAYS);
  const [editDay, setEditDay] = useState<Weekday>("Mon");
  const [batchId, setBatchId] = useState("");
  const [title, setTitle] = useState("");
  const [subject, setSubject] = useState("");
  const [grade, setGrade] = useState("");
  const [teacherName, setTeacherName] = useState(settings.teacherName);
  const [timeSlot, setTimeSlot] = useState("4:00 PM – 5:30 PM");
  const [startTime24, setStartTime24] = useState("16:00");
  const [endTime24, setEndTime24] = useState("17:30");
  const [room, setRoom] = useState("");
  const [notes, setNotes] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;

    if (editingEntry) {
      setEditDay(editingEntry.day);
      setBatchId(editingEntry.batchId ?? "");
      setTitle(editingEntry.title);
      setSubject(editingEntry.subject);
      setGrade(editingEntry.grade);
      setTeacherName(editingEntry.teacherName);
      setTimeSlot(editingEntry.timeSlot);
      const parsed = parseTimeRange24h(editingEntry.timeSlot);
      setStartTime24(parsed.start);
      setEndTime24(parsed.end);
      setRoom(editingEntry.room ?? "");
      setNotes(editingEntry.notes ?? "");
    } else {
      const slot = defaultTimeSlot?.trim() || "4:00 PM – 5:30 PM";
      const parsed = parseTimeRange24h(slot);
      setSelectedDays(defaultDay ? [defaultDay] : DEFAULT_DAYS);
      setBatchId("");
      setTitle("");
      setSubject("");
      setGrade("");
      setTeacherName(settings.teacherName || "");
      setTimeSlot(slot);
      setStartTime24(parsed.start || "16:00");
      setEndTime24(parsed.end || "17:30");
      setRoom("");
      setNotes("");
    }
  }, [open, editingEntry, defaultDay, defaultTimeSlot, settings.teacherName]);

  const handleBatchPreset = (selectedId: string) => {
    setBatchId(selectedId);
    if (!selectedId) return;
    const batch = batches.find((b) => b.id === selectedId);
    if (!batch) return;
    setTitle(batch.name);
    setSubject(batch.subject);
    setGrade(batch.grade);
    setTeacherName(batch.teacherName);
    if (!defaultTimeSlot) {
      setTimeSlot(batch.timing);
      const parsed = parseTimeRange24h(batch.timing);
      setStartTime24(parsed.start);
      setEndTime24(parsed.end);
    }
  };

  const handleTimePickerChange = (nextStart: string, nextEnd: string) => {
    setStartTime24(nextStart);
    setEndTime24(nextEnd);
    const formatted = formatTimeRange12h(nextStart, nextEnd);
    if (formatted) {
      setTimeSlot(formatted);
    }
  };

  const toggleDay = (day: Weekday) => {
    setSelectedDays((prev) =>
      prev.includes(day) ? prev.filter((d) => d !== day) : [...prev, day]
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!editingEntry && selectedDays.length === 0) {
      showToast({
        title: "Select weekday",
        description: "Choose at least one day for this manual timetable class.",
        variant: "error",
      });
      return;
    }

    if (!timeSlot.trim() || !title.trim() || !subject.trim() || !teacherName.trim()) {
      showToast({
        title: "Required fields missing",
        description: "Enter time slot, class title, subject, and teacher name.",
        variant: "error",
      });
      return;
    }

    setSaving(true);
    try {
      if (editingEntry) {
        const updated = await updateTimetableEntry(editingEntry.id, {
          day: editDay,
          timeSlot: timeSlot.trim(),
          title: title.trim(),
          subject: subject.trim(),
          grade: grade.trim() || "General",
          teacherName: teacherName.trim(),
          room: room.trim(),
          notes: notes.trim(),
          batchId: batchId.trim(),
        });
        if (updated) {
          showToast({
            title: "Timetable slot updated",
            description: `${updated.title} (${WEEKDAY_LABELS[updated.day]} • ${updated.timeSlot}) saved.`,
            variant: "success",
          });
          onClose();
        }
      } else {
        const created = await addTimetableEntries({
          days: selectedDays,
          timeSlot: timeSlot.trim(),
          title: title.trim(),
          subject: subject.trim(),
          grade: grade.trim() || "General",
          teacherName: teacherName.trim(),
          room: room.trim() || undefined,
          notes: notes.trim() || undefined,
          batchId: batchId.trim() || undefined,
        });
        if (created) {
          showToast({
            title: "Added to Weekly Timetable",
            description: `Saved ${created.length} class slot${created.length > 1 ? "s" : ""} for ${title.trim()}.`,
            variant: "success",
          });
          onClose();
        }
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={editingEntry ? "Edit Manual Timetable Slot" : "Add Manual Timetable Class"}
      description="Enter any day, custom time slot, subject, room, or teacher directly."
      size="lg"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {batches.length > 0 && (
          <div>
            <label
              htmlFor={`${baseId}-batch-preset`}
              className="block text-xs font-semibold text-slate-700"
            >
              Quick Fill from Existing Batch (Optional)
            </label>
            <select
              id={`${baseId}-batch-preset`}
              value={batchId}
              onChange={(e) => handleBatchPreset(e.target.value)}
              className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-teal-500"
            >
              <option value="">Manual Entry (Standalone Custom Class)</option>
              {batches.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name} — {b.subject} ({b.timing})
                </option>
              ))}
            </select>
          </div>
        )}

        <div>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-semibold text-slate-700">
              {editingEntry ? "Weekday *" : "Select Day(s) *"}
            </span>
            {!editingEntry && (
              <div className="flex flex-wrap gap-1.5 text-[11px]">
                <button
                  type="button"
                  onClick={() => setSelectedDays(["Mon", "Tue", "Wed", "Thu", "Fri", "Sat"])}
                  className="rounded-lg border border-slate-200 px-2 py-0.5 font-medium text-slate-600 hover:bg-slate-50"
                >
                  Mon–Sat
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedDays(["Mon", "Wed", "Fri"])}
                  className="rounded-lg border border-slate-200 px-2 py-0.5 font-medium text-slate-600 hover:bg-slate-50"
                >
                  MWF
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedDays(["Tue", "Thu", "Sat"])}
                  className="rounded-lg border border-slate-200 px-2 py-0.5 font-medium text-slate-600 hover:bg-slate-50"
                >
                  TTS
                </button>
              </div>
            )}
          </div>

          <div className="mt-1.5 flex flex-wrap gap-1.5">
            {ALL_WEEKDAYS.map((day) => {
              const active = editingEntry ? editDay === day : selectedDays.includes(day);
              return (
                <button
                  key={day}
                  type="button"
                  aria-pressed={active}
                  onClick={() => (editingEntry ? setEditDay(day) : toggleDay(day))}
                  className={`inline-flex items-center gap-1 rounded-xl border px-3 py-1.5 text-xs font-semibold transition-colors ${
                    active
                      ? "border-teal-600 bg-teal-600 text-white shadow-sm"
                      : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                  }`}
                >
                  {active && <Check className="h-3 w-3" />}
                  {day}
                </button>
              );
            })}
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 space-y-3">
          <div className="flex items-center gap-2 text-xs font-semibold text-navy-900">
            <Clock className="h-4 w-4 text-teal-600" />
            Time Slot (Pick Start/End or Type Manually)
          </div>
          <div className="grid gap-3 sm:grid-cols-3">
            <div>
              <label htmlFor={`${baseId}-start`} className="block text-[11px] font-semibold text-slate-600">
                Start Time
              </label>
              <input
                id={`${baseId}-start`}
                type="time"
                value={startTime24}
                onChange={(e) => handleTimePickerChange(e.target.value, endTime24)}
                className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-teal-500"
              />
            </div>
            <div>
              <label htmlFor={`${baseId}-end`} className="block text-[11px] font-semibold text-slate-600">
                End Time
              </label>
              <input
                id={`${baseId}-end`}
                type="time"
                value={endTime24}
                onChange={(e) => handleTimePickerChange(startTime24, e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-teal-500"
              />
            </div>
            <div>
              <label htmlFor={`${baseId}-timeslot`} className="block text-[11px] font-semibold text-slate-600">
                Time Slot Label *
              </label>
              <input
                id={`${baseId}-timeslot`}
                value={timeSlot}
                onChange={(e) => setTimeSlot(e.target.value)}
                placeholder="e.g. 4:00 PM – 5:30 PM"
                required
                className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-teal-500"
              />
            </div>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor={`${baseId}-title`} className="block text-xs font-semibold text-slate-700">
              Class / Session Title *
            </label>
            <input
              id={`${baseId}-title`}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Class 10 Maths or Doubt Session"
              required
              className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-teal-500"
            />
          </div>

          <div>
            <label htmlFor={`${baseId}-subject`} className="block text-xs font-semibold text-slate-700">
              Subject *
            </label>
            <input
              id={`${baseId}-subject`}
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              placeholder="e.g. Mathematics"
              required
              className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-teal-500"
            />
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          <div>
            <label htmlFor={`${baseId}-grade`} className="block text-xs font-semibold text-slate-700">
              Class / Grade
            </label>
            <input
              id={`${baseId}-grade`}
              value={grade}
              onChange={(e) => setGrade(e.target.value)}
              placeholder="e.g. Class 10"
              className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-teal-500"
            />
          </div>

          <div>
            <label htmlFor={`${baseId}-teacher`} className="block text-xs font-semibold text-slate-700">
              Teacher Name *
            </label>
            <input
              id={`${baseId}-teacher`}
              value={teacherName}
              onChange={(e) => setTeacherName(e.target.value)}
              placeholder="e.g. Prof. Rajesh Kulkarni"
              required
              className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-teal-500"
            />
          </div>

          <div>
            <label htmlFor={`${baseId}-room`} className="block text-xs font-semibold text-slate-700">
              Room / Hall (Optional)
            </label>
            <input
              id={`${baseId}-room`}
              value={room}
              onChange={(e) => setRoom(e.target.value)}
              placeholder="e.g. Room 102"
              className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-teal-500"
            />
          </div>
        </div>

        <div>
          <label htmlFor={`${baseId}-notes`} className="block text-xs font-semibold text-slate-700">
            Topic / Notes (Optional)
          </label>
          <input
            id={`${baseId}-notes`}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="e.g. Chapter 4 Practice or Weekly Test"
            className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-teal-500"
          />
        </div>

        <div className="flex items-center justify-end gap-3 border-t border-slate-100 pt-3">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 rounded-xl bg-teal-600 px-5 py-2 text-sm font-semibold text-white shadow-sm hover:bg-teal-700 disabled:opacity-70"
          >
            <CalendarPlus className="h-4 w-4" />
            {saving
              ? "Saving..."
              : editingEntry
                ? "Save Changes"
                : `Add to Timetable (${selectedDays.length} day${selectedDays.length === 1 ? "" : "s"})`}
          </button>
        </div>
      </form>
    </Modal>
  );
}
