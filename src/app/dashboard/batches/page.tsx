"use client";

import React, { useState } from "react";
import { useForm } from "react-hook-form";
import { BookOpen, Clock, Edit3, Eye, Layers, Plus, RefreshCw, Trash2, Users } from "lucide-react";
import { NewYearRolloverModal } from "@/components/dashboard/NewYearRolloverModal";
import { WeeklyTimetable } from "@/components/dashboard/WeeklyTimetable";
import { ConfirmDialog, Modal } from "@/components/ui/Modal";
import { EmptyState } from "@/components/ui/StatCard";
import { StatusBadge, getAutoPayTone } from "@/components/ui/StatusBadge";
import { useApp } from "@/context/AppContext";
import { SEMESTER_OPTIONS, formatBatchLabel, formatINR, getBatchYear } from "@/lib/format";
import { ALL_WEEKDAYS, getBatchWeekdays } from "@/lib/timetable";
import { Batch, Weekday } from "@/types";

interface BatchFormValues {
  name: string;
  subject: string;
  grade: string;
  timing: string;
  teacherName: string;
  defaultFee: number;
  academicYear: string;
  semester: string;
  days: Weekday[];
}

export default function BatchesPage() {
  const { batches, students, settings, addBatch, updateBatch, deleteBatch, showToast } = useApp();

  const [modalOpen, setModalOpen] = useState(false);
  const [editingBatch, setEditingBatch] = useState<Batch | null>(null);
  const [detailsBatch, setDetailsBatch] = useState<Batch | null>(null);
  const [deletingBatch, setDeletingBatch] = useState<Batch | null>(null);
  const [rolloverOpen, setRolloverOpen] = useState(false);
  const [yearFilter, setYearFilter] = useState<string>("all");
  const [semesterFilter, setSemesterFilter] = useState<string>("all");

  const activeYear = settings.academicYear || String(new Date().getFullYear());
  const nextYear = String((Number(activeYear) || new Date().getFullYear()) + 1);
  const baseYear = Number(activeYear) || new Date().getFullYear();

  const yearOptions = Array.from(
    new Set([
      String(baseYear - 1),
      String(baseYear),
      String(baseYear + 1),
      String(baseYear + 2),
      ...batches.map((b) => getBatchYear(b, activeYear)),
    ])
  ).sort((a, b) => b.localeCompare(a));

  const availableYears = Array.from(
    new Set(batches.map((b) => getBatchYear(b, activeYear)))
  ).sort((a, b) => b.localeCompare(a));

  const visibleBatches = batches.filter((b) => {
    const yearMatch = yearFilter === "all" || getBatchYear(b, activeYear) === yearFilter;
    const semMatch =
      semesterFilter === "all" || (b.semester ?? "").trim() === semesterFilter;
    return yearMatch && semMatch;
  });

  const {
    register,
    handleSubmit,
    reset,
    watch,
    setValue,
    formState: { errors },
  } = useForm<BatchFormValues>({
    defaultValues: {
      academicYear: activeYear,
      semester: "",
      days: ["Mon", "Wed", "Fri", "Sat"],
    },
  });

  const selectedDays = watch("days") ?? ["Mon", "Wed", "Fri", "Sat"];

  const toggleDay = (day: Weekday) => {
    const next = selectedDays.includes(day)
      ? selectedDays.filter((d) => d !== day)
      : [...selectedDays, day];
    setValue("days", next.length > 0 ? next : [day]);
  };

  const openCreate = () => {
    setEditingBatch(null);
    reset({
      name: "",
      subject: "",
      grade: "",
      timing: "",
      teacherName: settings.teacherName,
      defaultFee: 2500,
      academicYear: yearFilter !== "all" ? yearFilter : activeYear,
      semester: semesterFilter !== "all" ? semesterFilter : "",
      days: ["Mon", "Wed", "Fri", "Sat"],
    });
    setModalOpen(true);
  };

  const openEdit = (batch: Batch) => {
    setEditingBatch(batch);
    reset({
      name: batch.name,
      subject: batch.subject,
      grade: batch.grade,
      timing: batch.timing,
      teacherName: batch.teacherName,
      defaultFee: batch.defaultFee,
      academicYear: getBatchYear(batch, activeYear),
      semester: batch.semester ?? "",
      days: getBatchWeekdays(batch),
    });
    setModalOpen(true);
  };

  const onSubmit = async (data: BatchFormValues) => {
    if (editingBatch) {
      await updateBatch(editingBatch.id, {
        ...data,
        defaultFee: Number(data.defaultFee),
      });
      showToast({
        title: "Batch updated",
        description: `${data.name} details saved.`,
        variant: "success",
      });
      setModalOpen(false);
    } else {
      const created = await addBatch({
        ...data,
        defaultFee: Number(data.defaultFee),
      });
      if (created) {
        showToast({
          title: "Batch created",
          description: `${data.name} is ready for student enrollments.`,
          variant: "success",
        });
        setModalOpen(false);
      }
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-navy-900">Batch Management</h1>
          <p className="mt-1 text-sm text-slate-500">
            Organize tuition classes, timings, assigned teachers, and default monthly fees.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <span className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-navy-900 shadow-soft">
            Active Batch Year: {activeYear}
          </span>
          <button
            type="button"
            onClick={() => setRolloverOpen(true)}
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-teal-200 bg-teal-50 px-4 py-2.5 text-sm font-semibold text-teal-800 hover:bg-teal-100"
          >
            <RefreshCw className="h-4 w-4" />
            New {nextYear} Batch (Refresh App)
          </button>
          <button
            type="button"
            onClick={openCreate}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-teal-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-teal-700"
          >
            <Plus className="h-4 w-4" />
            Create Batch
          </button>
        </div>
      </div>

      {batches.length > 0 && (
        <div className="space-y-2.5">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-semibold text-slate-500">Filter by Year:</span>
            <button
              type="button"
              onClick={() => setYearFilter("all")}
              className={`rounded-xl border px-3 py-1.5 text-xs font-semibold transition-colors ${
                yearFilter === "all"
                  ? "border-teal-600 bg-teal-600 text-white"
                  : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
              }`}
            >
              All Years ({batches.length})
            </button>
            {availableYears.map((yr) => {
              const count = batches.filter((b) => getBatchYear(b, activeYear) === yr).length;
              return (
                <button
                  key={yr}
                  type="button"
                  onClick={() => setYearFilter(yr)}
                  className={`rounded-xl border px-3 py-1.5 text-xs font-semibold transition-colors ${
                    yearFilter === yr
                      ? "border-teal-600 bg-teal-600 text-white"
                      : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                  }`}
                >
                  {yr} ({count})
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-semibold text-slate-500">Filter by Semester:</span>
            <button
              type="button"
              onClick={() => setSemesterFilter("all")}
              className={`rounded-xl border px-3 py-1.5 text-xs font-semibold transition-colors ${
                semesterFilter === "all"
                  ? "border-navy-900 bg-navy-900 text-white"
                  : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
              }`}
            >
              All Semesters
            </button>
            {SEMESTER_OPTIONS.map((sem) => {
              const count = batches.filter((b) => (b.semester ?? "").trim() === sem).length;
              return (
                <button
                  key={sem}
                  type="button"
                  onClick={() => setSemesterFilter(sem)}
                  className={`rounded-xl border px-3 py-1.5 text-xs font-semibold transition-colors ${
                    semesterFilter === sem
                      ? "border-navy-900 bg-navy-900 text-white"
                      : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                  }`}
                >
                  {sem}
                  {count > 0 ? ` (${count})` : ""}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {visibleBatches.length === 0 ? (
        <EmptyState
          icon={Layers}
          title="No batches created yet"
          description="Create your first tuition batch to assign students and track attendance."
          action={
            <button
              type="button"
              onClick={openCreate}
              className="rounded-xl bg-teal-600 px-4 py-2 text-xs font-semibold text-white"
            >
              Create Batch
            </button>
          }
        />
      ) : (
        <div className="grid gap-5 md:grid-cols-2">
          {visibleBatches.map((batch, idx) => {
            const enrolled = students.filter((s) => s.batchId === batch.id);
            const batchDays = getBatchWeekdays(batch, idx);
            return (
              <div
                key={batch.id}
                className="flex flex-col justify-between rounded-2xl border border-slate-200/80 bg-white p-5 shadow-soft transition-all hover:border-teal-200 hover:shadow-card"
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <span className="inline-flex items-center rounded-lg bg-teal-50 px-2.5 py-0.5 text-xs font-semibold text-teal-700">
                        {batch.semester ? `${batch.semester} • ` : ""}
                        {batch.grade} • {batch.subject} • {batch.academicYear ?? activeYear}
                      </span>
                      <h2 className="mt-2 text-lg font-bold text-navy-900">{batch.name}</h2>
                    </div>
                    <div className="text-right">
                      <p className="text-xs text-slate-400">Default Fee</p>
                      <p className="text-base font-bold text-navy-900 tabular-nums">
                        {formatINR(batch.defaultFee)}/mo
                      </p>
                    </div>
                  </div>

                  <div className="mt-4 grid grid-cols-2 gap-3 rounded-xl bg-slate-50/80 p-3.5 text-xs text-slate-600">
                    <div className="flex items-center gap-2">
                      <Clock className="h-4 w-4 text-teal-600 shrink-0" />
                      <span className="truncate">{batch.timing}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Users className="h-4 w-4 text-teal-600 shrink-0" />
                      <span>{enrolled.length} Students</span>
                    </div>
                    <div className="col-span-2 flex items-center gap-2">
                      <BookOpen className="h-4 w-4 text-teal-600 shrink-0" />
                      <span>
                        Teacher: {batch.teacherName} • {batchDays.join(", ")}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-4">
                  <button
                    type="button"
                    onClick={() => setDetailsBatch(batch)}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-teal-700 hover:underline"
                  >
                    <Eye className="h-3.5 w-3.5" />
                    Batch Details ({enrolled.length})
                  </button>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => openEdit(batch)}
                      className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                    >
                      <Edit3 className="inline h-3.5 w-3.5 mr-1" />
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeletingBatch(batch)}
                      className="rounded-lg border border-rose-200 px-3 py-1.5 text-xs font-semibold text-rose-600 hover:bg-rose-50"
                    >
                      <Trash2 className="inline h-3.5 w-3.5 mr-1" />
                      Delete
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <WeeklyTimetable
        batches={batches}
        students={students}
        onSelectBatch={setDetailsBatch}
      />

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingBatch ? "Edit Batch" : "Create New Batch"}
      >
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700">Batch Name *</label>
            <input
              {...register("name", { required: "Batch name is required" })}
              placeholder="e.g. Class 10 CBSE Maths"
              className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-teal-500"
            />
            {errors.name && <p className="mt-1 text-xs text-rose-600">{errors.name.message}</p>}
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold text-slate-700">Subject *</label>
              <input
                {...register("subject", { required: "Subject is required" })}
                placeholder="e.g. Mathematics"
                className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-teal-500"
              />
              {errors.subject && (
                <p className="mt-1 text-xs text-rose-600">{errors.subject.message}</p>
              )}
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700">Class / Course *</label>
              <input
                {...register("grade", { required: "Class/Course is required" })}
                placeholder="e.g. BCA / BSc / Class 10"
                className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-teal-500"
              />
              {errors.grade && <p className="mt-1 text-xs text-rose-600">{errors.grade.message}</p>}
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700">
              Semester (1st Sem – 6th Sem)
            </label>
            <select
              {...register("semester")}
              className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-teal-500"
            >
              <option value="">Not Applicable / Coaching Class</option>
              {SEMESTER_OPTIONS.map((sem) => (
                <option key={sem} value={sem}>
                  {sem}
                </option>
              ))}
            </select>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold text-slate-700">Timing *</label>
              <input
                {...register("timing", { required: "Timing is required" })}
                placeholder="e.g. 4:00 PM – 5:30 PM"
                className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-teal-500"
              />
              {errors.timing && (
                <p className="mt-1 text-xs text-rose-600">{errors.timing.message}</p>
              )}
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700">
                Monthly Default Fee (₹) *
              </label>
              <input
                type="number"
                {...register("defaultFee", {
                  required: "Default fee is required",
                  min: { value: 100, message: "Minimum ₹100" },
                })}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-teal-500"
              />
              {errors.defaultFee && (
                <p className="mt-1 text-xs text-rose-600">{errors.defaultFee.message}</p>
              )}
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold text-slate-700">Batch Year *</label>
              <select
                {...register("academicYear", { required: "Batch year is required" })}
                className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-teal-500"
              >
                {yearOptions.map((yr) => (
                  <option key={yr} value={yr}>
                    {yr} Academic Year
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700">Assigned Teacher *</label>
              <input
                {...register("teacherName", { required: "Teacher name is required" })}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-teal-500"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700">Weekly Days *</label>
            <div className="mt-2 flex flex-wrap gap-2">
              {ALL_WEEKDAYS.map((day) => {
                const active = selectedDays.includes(day);
                return (
                  <button
                    key={day}
                    type="button"
                    onClick={() => toggleDay(day)}
                    className={`rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors ${
                      active
                        ? "border-teal-600 bg-teal-50 text-teal-700"
                        : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                    }`}
                  >
                    {day}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 border-t border-slate-100 pt-4">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-xl bg-teal-600 px-5 py-2 text-sm font-semibold text-white hover:bg-teal-700"
            >
              {editingBatch ? "Update Batch" : "Create Batch"}
            </button>
          </div>
        </form>
      </Modal>

      <Modal
        open={detailsBatch !== null}
        onClose={() => setDetailsBatch(null)}
        title={detailsBatch?.name ?? "Batch Details"}
        description={
          detailsBatch
            ? `${detailsBatch.subject} • ${detailsBatch.grade} • ${formatBatchLabel(detailsBatch, activeYear)} • ${detailsBatch.timing}`
            : undefined
        }
        size="lg"
      >
        {detailsBatch && (
          <div className="space-y-4">
            <div className="grid grid-cols-3 gap-3 rounded-xl bg-slate-50 p-3.5 text-xs">
              <div>
                <p className="text-slate-500">Teacher</p>
                <p className="font-semibold text-navy-900">{detailsBatch.teacherName}</p>
              </div>
              <div>
                <p className="text-slate-500">Default Fee</p>
                <p className="font-semibold text-navy-900 tabular-nums">
                  {formatINR(detailsBatch.defaultFee)}/month
                </p>
              </div>
              <div>
                <p className="text-slate-500">Enrolled Students</p>
                <p className="font-semibold text-navy-900">
                  {students.filter((s) => s.batchId === detailsBatch.id).length}
                </p>
              </div>
            </div>

            <div className="divide-y divide-slate-100 rounded-xl border border-slate-200">
              {students.filter((s) => s.batchId === detailsBatch.id).length === 0 ? (
                <p className="p-4 text-center text-sm text-slate-500">No students enrolled yet.</p>
              ) : (
                students
                  .filter((s) => s.batchId === detailsBatch.id)
                  .map((s) => (
                    <div key={s.id} className="flex items-center justify-between px-4 py-3 text-sm">
                      <div>
                        <p className="font-semibold text-navy-900">{s.name}</p>
                        <p className="text-xs text-slate-500">
                          {s.parentName} • +91 {s.parentPhone}
                        </p>
                      </div>
                      <StatusBadge label={s.autoPayStatus} tone={getAutoPayTone(s.autoPayStatus)} />
                    </div>
                  ))
              )}
            </div>
          </div>
        )}
      </Modal>

      <ConfirmDialog
        open={deletingBatch !== null}
        onClose={() => setDeletingBatch(null)}
        onConfirm={() => {
          if (deletingBatch) {
            deleteBatch(deletingBatch.id);
            showToast({
              title: "Batch deleted",
              description: `${deletingBatch.name} removed.`,
              variant: "info",
            });
          }
        }}
        title="Delete Batch"
        message={`Delete ${deletingBatch?.name ?? "this batch"}? Existing students in this batch will remain in Student Management until reassigned.`}
        confirmLabel="Delete Batch"
        tone="danger"
      />

      <NewYearRolloverModal open={rolloverOpen} onClose={() => setRolloverOpen(false)} />
    </div>
  );
}
