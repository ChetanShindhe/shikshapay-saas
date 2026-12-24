"use client";

import React, { useEffect, useState } from "react";
import { AlertTriangle, CheckCircle2, RefreshCw, Sparkles } from "lucide-react";
import { Modal } from "@/components/ui/Modal";
import { useApp } from "@/context/AppContext";

interface NewYearRolloverModalProps {
  open: boolean;
  onClose: () => void;
}

export function NewYearRolloverModal({ open, onClose }: NewYearRolloverModalProps) {
  const { settings, batches, students, rolloverAcademicYear, showToast } = useApp();

  const currentYear = settings.academicYear || String(new Date().getFullYear());
  const defaultNextYear = String((Number(currentYear) || new Date().getFullYear()) + 1);

  const [targetYear, setTargetYear] = useState(defaultNextYear);
  const [startBillingMonth, setStartBillingMonth] = useState(`January ${defaultNextYear}`);
  const [mode, setMode] = useState<"fresh" | "carry_forward">("fresh");
  const [keepScheduleTemplates, setKeepScheduleTemplates] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!open) return;
    const nextYr = String((Number(settings.academicYear) || new Date().getFullYear()) + 1);
    setTargetYear(nextYr);
    setStartBillingMonth(`January ${nextYr}`);
    setMode("fresh");
    setKeepScheduleTemplates(true);
  }, [open, settings.academicYear]);

  const handleYearChange = (val: string) => {
    setTargetYear(val);
    if (/^20\d{2}$/.test(val.trim())) {
      setStartBillingMonth(`January ${val.trim()}`);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanedYear = targetYear.trim();
    if (!/^20\d{2}$/.test(cleanedYear)) {
      showToast({
        title: "Invalid year",
        description: "Enter a 4-digit year such as 2027.",
        variant: "error",
      });
      return;
    }

    setSubmitting(true);
    try {
      const ok = await rolloverAcademicYear({
        targetYear: cleanedYear,
        mode,
        keepScheduleTemplates,
        startBillingMonth: startBillingMonth.trim() || `January ${cleanedYear}`,
      });
      if (ok) {
        showToast({
          title: `Application Refreshed for ${cleanedYear} Batch!`,
          description:
            mode === "fresh"
              ? `Started fresh ${cleanedYear} batches and updated receipt prefix to RCPT-${cleanedYear}.`
              : `Promoted ${students.length} students to ${cleanedYear} with clean attendance from 1st class.`,
          variant: "success",
        });
        onClose();
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Refresh Application for New Academic Year"
      description={`Roll over from Batch ${currentYear} into a fresh ${targetYear || "next-year"} batch cycle.`}
      size="md"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="rounded-xl border border-teal-200 bg-teal-50/70 p-3.5 text-xs text-teal-900">
          <div className="flex items-center justify-between font-semibold">
            <span>Current Active Batch Year</span>
            <span>{currentYear}</span>
          </div>
          <p className="mt-1 text-teal-800/80">
            Currently managing {batches.length} batch(es) and {students.length} student(s).
          </p>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label className="block text-xs font-semibold text-slate-700">
              New Batch Year *
            </label>
            <input
              value={targetYear}
              onChange={(e) => handleYearChange(e.target.value)}
              placeholder="2027"
              required
              pattern="20\d{2}"
              className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm font-bold outline-none focus:border-teal-500"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700">
              Starting Billing Month *
            </label>
            <input
              value={startBillingMonth}
              onChange={(e) => setStartBillingMonth(e.target.value)}
              placeholder={`January ${targetYear || "2027"}`}
              required
              className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-teal-500"
            />
          </div>
        </div>

        <div className="space-y-2.5">
          <p className="text-xs font-semibold text-slate-700">Choose Rollover Mode</p>

          <button
            type="button"
            onClick={() => setMode("fresh")}
            className={`w-full rounded-xl border p-3.5 text-left transition-all ${
              mode === "fresh"
                ? "border-teal-600 bg-teal-50/70 ring-1 ring-teal-600/20"
                : "border-slate-200 bg-white hover:bg-slate-50"
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 text-sm font-bold text-navy-900">
                <Sparkles className="h-4 w-4 text-teal-600" />
                Start Fresh {targetYear || "2027"} Batch (Clean Slate)
              </span>
              {mode === "fresh" && <CheckCircle2 className="h-4 w-4 text-teal-600" />}
            </div>
            <p className="mt-1 text-xs text-slate-600">
              Clears finished {currentYear} students, attendance, payments, mandates &amp; WhatsApp logs,
              updates receipt prefix to <span className="font-mono font-semibold">RCPT-{targetYear || "2027"}</span>,
              and prepares brand-new {targetYear || "2027"} batches for new admissions.
            </p>
          </button>

          {mode === "fresh" && (
            <label className="ml-2 flex items-center gap-2.5 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={keepScheduleTemplates}
                onChange={(e) => setKeepScheduleTemplates(e.target.checked)}
                className="h-4 w-4 accent-teal-600"
              />
              <span>
                Keep current batch subjects, timings &amp; Weekly Timetable slots (renamed to{" "}
                <span className="font-semibold">{targetYear || "2027"}</span>)
              </span>
            </label>
          )}

          <button
            type="button"
            onClick={() => setMode("carry_forward")}
            className={`w-full rounded-xl border p-3.5 text-left transition-all ${
              mode === "carry_forward"
                ? "border-teal-600 bg-teal-50/70 ring-1 ring-teal-600/20"
                : "border-slate-200 bg-white hover:bg-slate-50"
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 text-sm font-bold text-navy-900">
                <RefreshCw className="h-4 w-4 text-teal-600" />
                Carry Forward Existing Students to {targetYear || "2027"}
              </span>
              {mode === "carry_forward" && <CheckCircle2 className="h-4 w-4 text-teal-600" />}
            </div>
            <p className="mt-1 text-xs text-slate-600">
              Keeps current students &amp; AutoPay mandates, updates batches to {targetYear || "2027"},
              resets old attendance so 1st-class percentage starts fresh, and generates{" "}
              <span className="font-semibold">{startBillingMonth}</span> fee entries.
            </p>
          </button>
        </div>

        <div className="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-[11px] text-amber-900">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
          <span>
            {mode === "fresh"
              ? `This replaces ${currentYear} student, attendance, and fee records in MongoDB with a fresh ${targetYear} workspace.`
              : `This clears ${currentYear} attendance history so 1st-class percentage restarts cleanly for ${targetYear}.`}
          </span>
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
            disabled={submitting}
            className="inline-flex items-center gap-2 rounded-xl bg-teal-600 px-5 py-2 text-sm font-semibold text-white shadow-sm hover:bg-teal-700 disabled:opacity-70"
          >
            <RefreshCw className={`h-4 w-4 ${submitting ? "animate-spin" : ""}`} />
            {submitting ? "Refreshing..." : `Start ${targetYear || "2027"} Batch`}
          </button>
        </div>
      </form>
    </Modal>
  );
}
