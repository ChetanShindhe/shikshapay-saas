"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  Award,
  CheckCircle2,
  ClipboardCheck,
  Download,
  ExternalLink,
  FileText,
  Layers,
  Loader2,
  MessageSquare,
  Plus,
  Save,
  Send,
  Trash2,
  UserPlus,
} from "lucide-react";
import { EmptyState } from "@/components/ui/StatCard";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { useApp } from "@/context/AppContext";
import { downloadPdfFromApi } from "@/lib/api";
import {
  EXTRA_EXAM_OPTIONS,
  INTERNAL_EXAM_OPTIONS,
  SEMESTER_OPTIONS,
  formatIndianDate,
  getTodayISO,
} from "@/lib/format";
import { buildWhatsAppDeepLink } from "@/lib/whatsapp";
import { InternalExam, InternalMarkEntry, WhatsAppLog } from "@/types";

const ALL_EXAM_PRESETS: readonly string[] = [
  ...INTERNAL_EXAM_OPTIONS,
  ...EXTRA_EXAM_OPTIONS,
];

export default function InternalMarksPage() {
  const {
    batches,
    students,
    internalExams,
    addStudent,
    saveInternalExam,
    resendInternalMarks,
    deleteInternalExam,
    showToast,
  } = useApp();

  const [editingId, setEditingId] = useState<string | null>(null);
  const [selectedBatchId, setSelectedBatchId] = useState(batches[0]?.id ?? "");
  const [semester, setSemester] = useState(batches[0]?.semester || "1st Sem");
  const [examName, setExamName] = useState("1st Internal");
  const [customExamMode, setCustomExamMode] = useState(false);
  const [subject, setSubject] = useState(batches[0]?.subject ?? "");
  const [maxMarks, setMaxMarks] = useState<number>(30);
  const [passingMarks, setPassingMarks] = useState<number>(12);
  const [passingRulePct, setPassingRulePct] = useState<number | "custom">(40);
  const [examDate, setExamDate] = useState(getTodayISO());
  const [historySemesterFilter, setHistorySemesterFilter] = useState("all");
  const [historyExamFilter, setHistoryExamFilter] = useState("all");
  const [bulkObtainedMarks, setBulkObtainedMarks] = useState("");
  const [showQuickAddStudent, setShowQuickAddStudent] = useState(false);
  const [quickStudentName, setQuickStudentName] = useState("");
  const [quickParentName, setQuickParentName] = useState("");
  const [quickPhone, setQuickPhone] = useState("");
  const [quickObtainedMarks, setQuickObtainedMarks] = useState("");
  const [quickAbsent, setQuickAbsent] = useState(false);
  const [addingQuickStudent, setAddingQuickStudent] = useState(false);
  const [marksMap, setMarksMap] = useState<
    Record<string, { obtained: string; absent: boolean; remarks: string }>
  >({});
  const [savingMode, setSavingMode] = useState<"draft" | "publish" | null>(null);
  const [resendingId, setResendingId] = useState<string | null>(null);
  const [downloadingPdfId, setDownloadingPdfId] = useState<string | null>(null);
  const [lastPublishResult, setLastPublishResult] = useState<{
    exam: InternalExam;
    sentLogs: WhatsAppLog[];
    notifiedCount: number;
  } | null>(null);

  useEffect(() => {
    if (!selectedBatchId && batches[0]?.id) {
      setSelectedBatchId(batches[0].id);
      if (!subject) setSubject(batches[0].subject);
      if (batches[0].semester) setSemester(batches[0].semester);
    }
  }, [batches, selectedBatchId, subject]);

  const batchStudents = useMemo(
    () => students.filter((s) => s.batchId === selectedBatchId),
    [students, selectedBatchId]
  );

  useEffect(() => {
    if (editingId) return;
    setMarksMap((prev) => {
      const next: Record<string, { obtained: string; absent: boolean; remarks: string }> = {};
      for (const stu of batchStudents) {
        next[stu.id] = prev[stu.id] ?? { obtained: "", absent: false, remarks: "" };
      }
      return next;
    });
  }, [batchStudents, editingId]);

  const handleBatchChange = (batchId: string) => {
    setEditingId(null);
    setSelectedBatchId(batchId);
    const batch = batches.find((b) => b.id === batchId);
    if (batch?.subject) {
      setSubject(batch.subject);
    }
    if (batch?.semester) {
      setSemester(batch.semester);
    }
    const fresh: Record<string, { obtained: string; absent: boolean; remarks: string }> = {};
    for (const stu of students.filter((s) => s.batchId === batchId)) {
      fresh[stu.id] = { obtained: "", absent: false, remarks: "" };
    }
    setMarksMap(fresh);
  };

  const loadExamForEdit = (exam: InternalExam) => {
    setEditingId(exam.id);
    setSelectedBatchId(exam.batchId);
    setSemester(exam.semester || batches.find((b) => b.id === exam.batchId)?.semester || "1st Sem");
    setExamName(exam.examName);
    setCustomExamMode(!ALL_EXAM_PRESETS.includes(exam.examName));
    setSubject(exam.subject);
    setMaxMarks(exam.maxMarks);
    setPassingMarks(exam.passingMarks);
    setPassingRulePct("custom");
    setExamDate(exam.examDate);

    const byStudent = new Map(exam.marks.map((m) => [m.studentId, m]));
    const nextMap: Record<string, { obtained: string; absent: boolean; remarks: string }> = {};
    for (const stu of students.filter((s) => s.batchId === exam.batchId)) {
      const m = byStudent.get(stu.id);
      nextMap[stu.id] = {
        obtained: m && m.obtainedMarks !== null && !m.absent ? String(m.obtainedMarks) : "",
        absent: Boolean(m?.absent),
        remarks: m?.remarks || "",
      };
    }
    setMarksMap(nextMap);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const resetForm = () => {
    setEditingId(null);
    const fresh: Record<string, { obtained: string; absent: boolean; remarks: string }> = {};
    for (const stu of batchStudents) {
      fresh[stu.id] = { obtained: "", absent: false, remarks: "" };
    }
    setMarksMap(fresh);
  };

  const buildMarksPayload = (): InternalMarkEntry[] => {
    return batchStudents.map((stu) => {
      const row = marksMap[stu.id] ?? { obtained: "", absent: false, remarks: "" };
      const parsed = row.obtained.trim() === "" ? null : Number(row.obtained);
      return {
        studentId: stu.id,
        studentName: stu.name,
        parentName: stu.parentName,
        parentPhone: stu.parentPhone,
        obtainedMarks: row.absent || parsed === null || Number.isNaN(parsed) ? null : parsed,
        absent: row.absent,
        remarks: row.remarks,
      };
    });
  };

  const handleMaxMarksChange = (nextMaxRaw: number) => {
    const safeMax = Number.isNaN(nextMaxRaw) ? 1 : Math.max(1, Math.min(500, nextMaxRaw));
    setMaxMarks(safeMax);
    if (passingRulePct !== "custom") {
      setPassingMarks(Math.ceil((safeMax * passingRulePct) / 100));
    } else if (passingMarks > safeMax) {
      setPassingMarks(safeMax);
    }
  };

  const applyPassingRule = (rule: number | "custom") => {
    setPassingRulePct(rule);
    if (rule !== "custom") {
      setPassingMarks(Math.min(maxMarks, Math.ceil((maxMarks * rule) / 100)));
    }
  };

  const applyBulkObtainedToPresent = (valueStr: string) => {
    const numeric = Number(valueStr);
    if (valueStr.trim() === "" || Number.isNaN(numeric) || numeric < 0 || numeric > maxMarks) {
      showToast({
        title: "Enter valid obtained marks",
        description: `Enter a number between 0 and ${maxMarks}.`,
        variant: "error",
      });
      return;
    }
    setMarksMap((prev) => {
      const next = { ...prev };
      for (const stu of batchStudents) {
        const existing = next[stu.id] ?? { obtained: "", absent: false, remarks: "" };
        if (!existing.absent) {
          next[stu.id] = { ...existing, obtained: String(numeric) };
        }
      }
      return next;
    });
    showToast({
      title: "Obtained marks applied",
      description: `Set ${numeric} / ${maxMarks} for all present students.`,
      variant: "success",
    });
  };

  const clearAllObtainedMarks = () => {
    setMarksMap((prev) => {
      const next = { ...prev };
      for (const stu of batchStudents) {
        next[stu.id] = {
          ...(next[stu.id] ?? { obtained: "", absent: false, remarks: "" }),
          obtained: "",
          absent: false,
        };
      }
      return next;
    });
  };

  const handleQuickAddStudentWithMarks = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedBatchId) {
      showToast({ title: "Select a class/batch first", variant: "error" });
      return;
    }
    const cleanName = quickStudentName.trim();
    const digits = quickPhone.replace(/\D/g, "").slice(-10);
    if (!cleanName || digits.length < 10) {
      showToast({
        title: "Student name & 10-digit mobile required",
        description: "Enter student name and 10-digit mobile number for WhatsApp alerts.",
        variant: "error",
      });
      return;
    }
    if (!quickAbsent && quickObtainedMarks.trim() !== "") {
      const parsed = Number(quickObtainedMarks);
      if (Number.isNaN(parsed) || parsed < 0 || parsed > maxMarks) {
        showToast({
          title: "Invalid obtained marks",
          description: `Obtained marks must be between 0 and ${maxMarks}.`,
          variant: "error",
        });
        return;
      }
    }

    const selectedBatch = batches.find((b) => b.id === selectedBatchId);
    setAddingQuickStudent(true);
    try {
      const created = await addStudent({
        name: cleanName,
        parentName: quickParentName.trim() || "Parent",
        parentPhone: digits,
        batchId: selectedBatchId,
        monthlyFee: selectedBatch?.defaultFee ?? 2500,
        billingDate: 5,
        autoPayStatus: "Pending",
        paymentStatus: "Pending",
      });
      if (created) {
        setMarksMap((prev) => ({
          ...prev,
          [created.id]: {
            obtained: quickAbsent ? "" : quickObtainedMarks.trim(),
            absent: quickAbsent,
            remarks: "",
          },
        }));
        setQuickStudentName("");
        setQuickParentName("");
        setQuickPhone("");
        setQuickObtainedMarks("");
        setQuickAbsent(false);
        showToast({
          title: `${created.name} added`,
          description: quickAbsent
            ? "Student added and marked Absent."
            : quickObtainedMarks.trim()
              ? `Student added with ${quickObtainedMarks.trim()} / ${maxMarks} obtained marks.`
              : "Student added to batch marksheet.",
          variant: "success",
        });
      }
    } finally {
      setAddingQuickStudent(false);
    }
  };

  const handleSave = async (publish: boolean) => {
    if (!selectedBatchId) {
      showToast({ title: "Select a class/batch first", variant: "error" });
      return;
    }
    if (!examName.trim() || !subject.trim() || maxMarks <= 0) {
      showToast({
        title: "Missing exam details",
        description: "Enter exam name, subject, and valid max marks.",
        variant: "error",
      });
      return;
    }
    if (passingMarks < 0 || passingMarks > maxMarks) {
      showToast({
        title: "Invalid passing marks",
        description: `Passing marks must be between 0 and ${maxMarks}.`,
        variant: "error",
      });
      return;
    }
    if (batchStudents.length === 0) {
      showToast({
        title: "No students in this class",
        description: "Add students to this batch before uploading marks.",
        variant: "error",
      });
      return;
    }

    if (publish) {
      const missingCount = batchStudents.filter((stu) => {
        const row = marksMap[stu.id];
        return !row?.absent && (!row?.obtained || row.obtained.trim() === "");
      }).length;
      if (missingCount > 0) {
        showToast({
          title: "Enter marks for all students",
          description: `${missingCount} student(s) still need marks or Absent selected before ending the internal exam.`,
          variant: "error",
        });
        return;
      }
    }

    setSavingMode(publish ? "publish" : "draft");
    try {
      const res = await saveInternalExam({
        id: editingId ?? undefined,
        batchId: selectedBatchId,
        semester: semester.trim(),
        examName: examName.trim(),
        subject: subject.trim(),
        maxMarks: Number(maxMarks),
        passingMarks: Number(passingMarks),
        examDate,
        marks: buildMarksPayload(),
        publish,
      });

      if (res) {
        if (publish) {
          setLastPublishResult(res);
          resetForm();
          showToast({
            title: `${res.exam.examName} Completed & PDF Sent!`,
            description: `Class-wise PDF sent to Principal Portal (${res.exam.pdfReportNo || "PDF Ready"}) & marks sent to ${res.notifiedCount} mobile number(s).`,
            variant: "whatsapp",
          });
        } else {
          setEditingId(res.exam.id);
          showToast({
            title: "Saved & Class-Wise PDF Sent to Principal",
            description: `Marks saved (${res.exam.pdfReportNo || "PDF Ready"}) and available in PDF format in Principal Portal.`,
            variant: "success",
          });
        }
      }
    } finally {
      setSavingMode(null);
    }
  };

  const handleResend = async (examId: string) => {
    setResendingId(examId);
    try {
      const res = await resendInternalMarks(examId);
      if (res) {
        setLastPublishResult(res);
        showToast({
          title: "Internal marks sent!",
          description: `Sent to ${res.notifiedCount} registered mobile number(s).`,
          variant: "whatsapp",
        });
      }
    } finally {
      setResendingId(null);
    }
  };

  const handleDownloadExamPdf = async (exam: InternalExam) => {
    setDownloadingPdfId(exam.id);
    try {
      const safeName = `${exam.batchName}_${exam.examName}_${exam.subject}.pdf`.replace(
        /\s+/g,
        "_"
      );
      const filename = await downloadPdfFromApi(`/api/internal-marks/${exam.id}/pdf`, safeName);
      showToast({
        title: "Class-Wise PDF Downloaded",
        description: `${filename} ready (same PDF sent to Principal Portal).`,
        variant: "success",
      });
    } catch (err) {
      showToast({
        title: "PDF Download Failed",
        description: err instanceof Error ? err.message : "Could not generate PDF.",
        variant: "error",
      });
    } finally {
      setDownloadingPdfId(null);
    }
  };

  const filteredInternalExams = useMemo(() => {
    return internalExams.filter((ex) => {
      if (
        historySemesterFilter !== "all" &&
        (ex.semester || "").trim() !== historySemesterFilter
      ) {
        return false;
      }
      if (historyExamFilter !== "all" && ex.examName.trim() !== historyExamFilter) {
        return false;
      }
      return true;
    });
  }, [internalExams, historySemesterFilter, historyExamFilter]);

  const marksSummary = useMemo(() => {
    let pass = 0;
    let fail = 0;
    let absent = 0;
    let pending = 0;
    let sum = 0;
    let entered = 0;

    for (const stu of batchStudents) {
      const row = marksMap[stu.id];
      if (row?.absent) {
        absent += 1;
        continue;
      }
      const raw = row?.obtained?.trim() ?? "";
      if (raw === "") {
        pending += 1;
        continue;
      }
      const val = Number(raw);
      if (Number.isNaN(val)) {
        pending += 1;
        continue;
      }
      entered += 1;
      sum += val;
      if (val >= passingMarks) pass += 1;
      else fail += 1;
    }

    const avg = entered > 0 ? Math.round((sum / entered) * 10) / 10 : null;
    return { pass, fail, absent, pending, entered, avg };
  }, [batchStudents, marksMap, passingMarks]);

  const passingPctDisplay =
    maxMarks > 0 ? Math.round((passingMarks / maxMarks) * 100) : 0;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-navy-900">
            Internal Marks Uploading
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Enter student internal marks. Every upload automatically goes to the Principal Portal in class-wise PDF format, and ending an exam sends marks to registered mobile numbers.
          </p>
        </div>
        {editingId && (
          <button
            type="button"
            onClick={resetForm}
            className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            + Create New Internal
          </button>
        )}
      </div>

      {batches.length === 0 ? (
        <EmptyState
          icon={Layers}
          title="No classes or batches created yet"
          description="Create your college class/batch and enroll students first to upload internal marks."
          action={
            <Link
              href="/dashboard/batches"
              className="inline-flex items-center gap-2 rounded-xl bg-teal-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-teal-700"
            >
              Create Class / Batch
            </Link>
          }
        />
      ) : (
        <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-card sm:p-6 space-y-5">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-12">
            <div className="lg:col-span-3">
              <label className="block text-xs font-semibold text-slate-700">Class / Batch *</label>
              <select
                value={selectedBatchId}
                onChange={(e) => handleBatchChange(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-teal-500"
              >
                {batches.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name}
                    {b.semester ? ` (${b.semester})` : ""}
                  </option>
                ))}
              </select>
            </div>

            <div className="lg:col-span-2">
              <label className="block text-xs font-semibold text-slate-700">Subject *</label>
              <input
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                placeholder="e.g. DBMS / Java"
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-teal-500"
              />
            </div>

            <div className="grid grid-cols-3 gap-2 sm:col-span-2 lg:col-span-5">
              <div>
                <label className="block text-xs font-semibold text-slate-700">Max Marks *</label>
                <input
                  type="number"
                  min={1}
                  max={500}
                  value={maxMarks}
                  onChange={(e) => handleMaxMarksChange(Number(e.target.value))}
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm font-semibold text-navy-900 outline-none focus:border-teal-500"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  Passing Marks *
                </label>
                <input
                  type="number"
                  min={0}
                  max={maxMarks}
                  value={passingMarks}
                  onChange={(e) => {
                    const nextVal = Math.max(0, Math.min(maxMarks, Number(e.target.value) || 0));
                    setPassingMarks(nextVal);
                    setPassingRulePct("custom");
                  }}
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm font-semibold text-navy-900 outline-none focus:border-teal-500"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-teal-800">
                  Geted Marks
                </label>
                {batchStudents.length === 1 ? (
                  <input
                    type="number"
                    min={0}
                    max={maxMarks}
                    step="0.5"
                    disabled={Boolean(marksMap[batchStudents[0].id]?.absent)}
                    value={
                      marksMap[batchStudents[0].id]?.absent
                        ? ""
                        : marksMap[batchStudents[0].id]?.obtained ?? ""
                    }
                    onChange={(e) => {
                      const raw = e.target.value;
                      if (raw !== "") {
                        const num = Number(raw);
                        if (!Number.isNaN(num) && num > maxMarks) return;
                      }
                      const sid = batchStudents[0].id;
                      setMarksMap((prev) => ({
                        ...prev,
                        [sid]: {
                          ...(prev[sid] ?? { obtained: "", absent: false, remarks: "" }),
                          obtained: raw,
                        },
                      }));
                    }}
                    placeholder={
                      marksMap[batchStudents[0].id]?.absent ? "AB" : `0 - ${maxMarks}`
                    }
                    className="mt-1 w-full rounded-xl border border-teal-300 bg-teal-50/40 px-3 py-2.5 text-sm font-semibold text-navy-900 outline-none focus:border-teal-600 disabled:bg-slate-100"
                  />
                ) : batchStudents.length === 0 ? (
                  <input
                    type="number"
                    min={0}
                    max={maxMarks}
                    step="0.5"
                    disabled={quickAbsent}
                    value={quickAbsent ? "" : quickObtainedMarks}
                    onChange={(e) => {
                      const raw = e.target.value;
                      if (raw !== "") {
                        const num = Number(raw);
                        if (!Number.isNaN(num) && num > maxMarks) return;
                      }
                      setQuickObtainedMarks(raw);
                    }}
                    placeholder={quickAbsent ? "AB" : `0 - ${maxMarks}`}
                    className="mt-1 w-full rounded-xl border border-teal-300 bg-teal-50/40 px-3 py-2.5 text-sm font-semibold text-navy-900 outline-none focus:border-teal-600 disabled:bg-slate-100"
                  />
                ) : (
                  <div className="mt-1 flex h-[42px] items-center justify-between rounded-xl border border-teal-200 bg-teal-50/50 px-3 text-sm font-semibold text-navy-900">
                    <span>
                      {marksSummary.avg !== null ? `Avg ${marksSummary.avg}` : "In Table"}
                    </span>
                    <span className="text-xs font-medium text-slate-500">/{maxMarks}</span>
                  </div>
                )}
              </div>
            </div>

            <div className="lg:col-span-2">
              <label className="block text-xs font-semibold text-slate-700">Exam Date *</label>
              <input
                type="date"
                value={examDate}
                onChange={(e) => setExamDate(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-teal-500"
              />
            </div>
          </div>

          <div className="grid gap-4 rounded-xl border border-slate-200/80 bg-slate-50/70 p-4 lg:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold text-slate-700">
                Max Marks Quick Options
              </label>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {[20, 25, 30, 50, 80, 100].map((val) => {
                  const active = maxMarks === val;
                  return (
                    <button
                      key={val}
                      type="button"
                      onClick={() => handleMaxMarksChange(val)}
                      className={`rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors ${
                        active
                          ? "border-navy-900 bg-navy-900 text-white shadow-sm"
                          : "border-slate-200 bg-white text-slate-700 hover:bg-slate-100"
                      }`}
                    >
                      {val} Marks
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label className="block text-xs font-semibold text-slate-700">
                  Passing Marks Option ({passingMarks} / {maxMarks} = {passingPctDisplay}%)
                </label>
              </div>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {[35, 40, 50, 60].map((pct) => {
                  const calc = Math.min(maxMarks, Math.ceil((maxMarks * pct) / 100));
                  const active = passingRulePct === pct;
                  return (
                    <button
                      key={pct}
                      type="button"
                      onClick={() => applyPassingRule(pct)}
                      className={`rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors ${
                        active
                          ? "border-emerald-600 bg-emerald-600 text-white shadow-sm"
                          : "border-slate-200 bg-white text-slate-700 hover:bg-slate-100"
                      }`}
                    >
                      {pct}% ({calc})
                    </button>
                  );
                })}
                <button
                  type="button"
                  onClick={() => applyPassingRule("custom")}
                  className={`rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors ${
                    passingRulePct === "custom"
                      ? "border-emerald-600 bg-emerald-600 text-white shadow-sm"
                      : "border-slate-200 bg-white text-slate-700 hover:bg-slate-100"
                  }`}
                >
                  Custom ({passingMarks})
                </button>
              </div>
            </div>
          </div>

          <div className="grid gap-4 rounded-xl border border-slate-200/80 bg-slate-50/70 p-4 lg:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold text-slate-700">
                Semester (1st Sem – 6th Sem) *
              </label>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {SEMESTER_OPTIONS.map((sem) => {
                  const active = semester === sem;
                  return (
                    <button
                      key={sem}
                      type="button"
                      onClick={() => setSemester(sem)}
                      className={`rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors ${
                        active
                          ? "border-navy-900 bg-navy-900 text-white shadow-sm"
                          : "border-slate-200 bg-white text-slate-700 hover:bg-slate-100"
                      }`}
                    >
                      {sem}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700">
                Internal Exam (1st – 5th Internal) *
              </label>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {ALL_EXAM_PRESETS.map((preset) => {
                  const active = !customExamMode && examName === preset;
                  return (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => {
                        setCustomExamMode(false);
                        setExamName(preset);
                      }}
                      className={`rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors ${
                        active
                          ? "border-teal-600 bg-teal-600 text-white shadow-sm"
                          : "border-slate-200 bg-white text-slate-700 hover:bg-slate-100"
                      }`}
                    >
                      {preset}
                    </button>
                  );
                })}
                <button
                  type="button"
                  onClick={() => {
                    setCustomExamMode(true);
                    if (ALL_EXAM_PRESETS.includes(examName)) setExamName("");
                  }}
                  className={`rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors ${
                    customExamMode
                      ? "border-teal-600 bg-teal-600 text-white shadow-sm"
                      : "border-slate-200 bg-white text-slate-700 hover:bg-slate-100"
                  }`}
                >
                  Custom
                </button>
              </div>
              {customExamMode && (
                <input
                  value={examName}
                  onChange={(e) => setExamName(e.target.value)}
                  placeholder="Enter custom internal exam name"
                  className="mt-2 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs outline-none focus:border-teal-500"
                />
              )}
            </div>
          </div>

          <div className="rounded-xl border border-teal-200/80 bg-teal-50/40 p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="text-xs font-bold uppercase tracking-wider text-teal-900">
                  Geted / Obtained Marks Options &amp; Student Entry
                </h3>
                <p className="mt-0.5 text-xs text-slate-600">
                  Passing Marks: <strong className="text-navy-900">{passingMarks} / {maxMarks}</strong>
                  {batchStudents.length > 0 ? (
                    <>
                      {" "}• Pass: <strong className="text-emerald-700">{marksSummary.pass}</strong> • Fail:{" "}
                      <strong className="text-rose-600">{marksSummary.fail}</strong> • Absent:{" "}
                      <strong className="text-slate-700">{marksSummary.absent}</strong>
                      {marksSummary.avg !== null ? (
                        <> • Avg Geted Marks: <strong className="text-navy-900">{marksSummary.avg}</strong></>
                      ) : null}
                    </>
                  ) : null}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowQuickAddStudent((v) => !v)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-teal-300 bg-white px-3 py-1.5 text-xs font-semibold text-teal-800 hover:bg-teal-50"
              >
                <UserPlus className="h-3.5 w-3.5" />
                {showQuickAddStudent || batchStudents.length === 0
                  ? "Quick Add Student & Geted Marks"
                  : "+ Add Student & Geted Marks"}
              </button>
            </div>

            {batchStudents.length > 0 && (
              <div className="flex flex-wrap items-center gap-2 border-t border-teal-100 pt-3">
                <span className="text-xs font-semibold text-slate-700">Bulk Geted Marks:</span>
                <input
                  type="number"
                  min={0}
                  max={maxMarks}
                  step="0.5"
                  value={bulkObtainedMarks}
                  onChange={(e) => setBulkObtainedMarks(e.target.value)}
                  placeholder={`0 - ${maxMarks}`}
                  className="w-28 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-navy-900 outline-none focus:border-teal-500"
                />
                <button
                  type="button"
                  onClick={() => applyBulkObtainedToPresent(bulkObtainedMarks)}
                  className="rounded-lg bg-teal-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-teal-700"
                >
                  Apply to All Present
                </button>
                <button
                  type="button"
                  onClick={() => applyBulkObtainedToPresent(String(passingMarks))}
                  className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-700 hover:bg-emerald-100"
                >
                  Set Passing Marks ({passingMarks})
                </button>
                <button
                  type="button"
                  onClick={clearAllObtainedMarks}
                  className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-50"
                >
                  Clear All Marks
                </button>
              </div>
            )}

            {(showQuickAddStudent || batchStudents.length === 0) && (
              <form
                onSubmit={(e) => void handleQuickAddStudentWithMarks(e)}
                className="grid gap-3 rounded-xl border border-teal-200 bg-white p-3.5 sm:grid-cols-2 lg:grid-cols-5"
              >
                <div>
                  <label className="block text-[11px] font-semibold text-slate-700">
                    Student Name *
                  </label>
                  <input
                    type="text"
                    value={quickStudentName}
                    onChange={(e) => setQuickStudentName(e.target.value)}
                    placeholder="e.g. Kiran Kumar"
                    className="mt-1 w-full rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs outline-none focus:border-teal-500"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-700">
                    Parent Name
                  </label>
                  <input
                    type="text"
                    value={quickParentName}
                    onChange={(e) => setQuickParentName(e.target.value)}
                    placeholder="Optional"
                    className="mt-1 w-full rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs outline-none focus:border-teal-500"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-700">
                    Mobile No (+91) *
                  </label>
                  <input
                    type="tel"
                    value={quickPhone}
                    onChange={(e) => setQuickPhone(e.target.value)}
                    placeholder="10-digit mobile"
                    className="mt-1 w-full rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs outline-none focus:border-teal-500"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-700">
                    Geted Marks (/{maxMarks})
                  </label>
                  <div className="mt-1 flex items-center gap-2">
                    <input
                      type="number"
                      min={0}
                      max={maxMarks}
                      step="0.5"
                      disabled={quickAbsent}
                      value={quickAbsent ? "" : quickObtainedMarks}
                      onChange={(e) => setQuickObtainedMarks(e.target.value)}
                      placeholder={quickAbsent ? "Absent" : `0 - ${maxMarks}`}
                      className="w-full rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-semibold outline-none focus:border-teal-500 disabled:bg-slate-100"
                    />
                    <label className="inline-flex shrink-0 items-center gap-1 text-[11px] font-semibold text-slate-600">
                      <input
                        type="checkbox"
                        checked={quickAbsent}
                        onChange={(e) => setQuickAbsent(e.target.checked)}
                      />
                      AB
                    </label>
                  </div>
                </div>
                <div className="flex items-end">
                  <button
                    type="submit"
                    disabled={addingQuickStudent}
                    className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-navy-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-800 disabled:opacity-60"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    {addingQuickStudent ? "Adding..." : "Add & Set Marks"}
                  </button>
                </div>
              </form>
            )}
          </div>

          {batchStudents.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50 px-4 py-6 text-center text-sm text-slate-500">
              Add students above with their Obtained Marks, or open{" "}
              <Link href="/dashboard/students" className="font-semibold text-teal-700 underline">
                Students Management →
              </Link>
            </div>
          ) : (
            <>
              <div className="overflow-x-auto rounded-xl border border-slate-200">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-slate-100 bg-slate-50/80 text-xs font-semibold uppercase tracking-wider text-slate-500">
                    <tr>
                      <th className="px-4 py-3">Student &amp; Registered Mobile</th>
                      <th className="px-4 py-3">
                        Geted / Obtained Marks (/{maxMarks} • Pass: {passingMarks})
                      </th>
                      <th className="px-4 py-3">Attendance</th>
                      <th className="px-4 py-3">Result (vs Passing)</th>
                      <th className="px-4 py-3">Remarks (Optional)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {batchStudents.map((stu) => {
                      const entry = marksMap[stu.id] ?? {
                        obtained: "",
                        absent: false,
                        remarks: "",
                      };
                      const numVal =
                        entry.obtained.trim() === "" ? null : Number(entry.obtained);
                      const validNum =
                        numVal !== null && !Number.isNaN(numVal) ? numVal : null;
                      const pct =
                        !entry.absent && validNum !== null && maxMarks > 0
                          ? Math.round((validNum / maxMarks) * 100)
                          : null;
                      const passed =
                        !entry.absent && validNum !== null && validNum >= passingMarks;

                      return (
                        <tr key={stu.id} className="hover:bg-slate-50/60">
                          <td className="px-4 py-3">
                            <p className="font-semibold text-navy-900">{stu.name}</p>
                            <p className="text-xs text-slate-500">
                              {stu.parentName} • +91 {stu.parentPhone}
                            </p>
                          </td>
                          <td className="px-4 py-3">
                            <div className="flex items-center gap-1.5">
                              <input
                                type="number"
                                min={0}
                                max={maxMarks}
                                step="0.5"
                                disabled={entry.absent}
                                value={entry.absent ? "" : entry.obtained}
                                onChange={(e) => {
                                  const raw = e.target.value;
                                  if (raw !== "") {
                                    const num = Number(raw);
                                    if (!Number.isNaN(num) && num > maxMarks) {
                                      return;
                                    }
                                  }
                                  setMarksMap((prev) => ({
                                    ...prev,
                                    [stu.id]: {
                                      ...(prev[stu.id] ?? {
                                        obtained: "",
                                        absent: false,
                                        remarks: "",
                                      }),
                                      obtained: raw,
                                    },
                                  }));
                                }}
                                placeholder={entry.absent ? "Absent" : `0 - ${maxMarks}`}
                                className="w-24 rounded-lg border border-slate-200 px-3 py-1.5 text-sm font-semibold text-navy-900 outline-none focus:border-teal-500 disabled:bg-slate-100"
                              />
                              <span className="text-xs font-medium text-slate-400">
                                / {maxMarks}
                              </span>
                            </div>
                          </td>
                          <td className="px-4 py-3">
                            <button
                              type="button"
                              onClick={() =>
                                setMarksMap((prev) => ({
                                  ...prev,
                                  [stu.id]: {
                                    ...(prev[stu.id] ?? { obtained: "", absent: false, remarks: "" }),
                                    absent: !entry.absent,
                                  },
                                }))
                              }
                              className={`rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors ${
                                entry.absent
                                  ? "border-rose-200 bg-rose-50 text-rose-700"
                                  : "border-emerald-200 bg-emerald-50 text-emerald-700"
                              }`}
                            >
                              {entry.absent ? "Absent in Exam" : "Present"}
                            </button>
                          </td>
                          <td className="px-4 py-3">
                            {entry.absent ? (
                              <StatusBadge label="Absent" tone="rose" />
                            ) : validNum === null ? (
                              <StatusBadge label="Pending" tone="slate" />
                            ) : (
                              <StatusBadge
                                label={`${passed ? "Pass" : "Fail"} (${pct}%)`}
                                tone={passed ? "emerald" : "rose"}
                              />
                            )}
                          </td>
                          <td className="px-4 py-3">
                            <input
                              value={entry.remarks}
                              onChange={(e) =>
                                setMarksMap((prev) => ({
                                  ...prev,
                                  [stu.id]: {
                                    ...(prev[stu.id] ?? { obtained: "", absent: false, remarks: "" }),
                                    remarks: e.target.value,
                                  },
                                }))
                              }
                              placeholder="Optional note"
                              className="w-full min-w-[140px] rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs outline-none focus:border-teal-500"
                            />
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              <div className="flex flex-wrap items-center justify-end gap-3 pt-1">
                <button
                  type="button"
                  disabled={savingMode !== null}
                  onClick={() => handleSave(false)}
                  className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-navy-900 hover:bg-slate-50 disabled:opacity-60"
                >
                  {savingMode === "draft" ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Save className="h-4 w-4" />
                  )}
                  Save Draft
                </button>
                <button
                  type="button"
                  disabled={savingMode !== null}
                  onClick={() => handleSave(true)}
                  className="inline-flex items-center gap-2 rounded-xl bg-teal-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-teal-700 disabled:opacity-60"
                >
                  {savingMode === "publish" ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Send className="h-4 w-4" />
                  )}
                  End Internal &amp; Send Marks to Mobile
                </button>
              </div>
            </>
          )}
        </div>
      )}

      {lastPublishResult && (
        <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <CheckCircle2 className="h-5 w-5 text-emerald-600" />
              <div>
                <h2 className="text-sm font-bold text-navy-900">
                  {lastPublishResult.exam.examName} ({lastPublishResult.exam.subject}) Completed!
                </h2>
                <p className="text-xs text-emerald-800">
                  Class-wise PDF sent to Principal Portal ({lastPublishResult.exam.pdfReportNo || "PDF Ready"}) &amp; marks sent to {lastPublishResult.notifiedCount} registered mobile number(s).
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={downloadingPdfId === lastPublishResult.exam.id}
                onClick={() => void handleDownloadExamPdf(lastPublishResult.exam)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-300 bg-white px-3 py-1.5 text-xs font-semibold text-emerald-800 hover:bg-emerald-100 disabled:opacity-60"
              >
                <Download className="h-3.5 w-3.5" />
                {downloadingPdfId === lastPublishResult.exam.id ? "Generating..." : "Download Class PDF"}
              </button>
              <button
                type="button"
                onClick={() => setLastPublishResult(null)}
                className="text-xs font-semibold text-slate-600 hover:underline"
              >
                Dismiss
              </button>
            </div>
          </div>

          {lastPublishResult.sentLogs.length > 0 && (
            <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
              {lastPublishResult.sentLogs.map((log) => (
                <div
                  key={log.id}
                  className="flex items-center justify-between gap-2 rounded-xl border border-emerald-200 bg-white px-3 py-2 text-xs"
                >
                  <div className="min-w-0">
                    <p className="truncate font-semibold text-navy-900">{log.parentName}</p>
                    <p className="text-[11px] text-slate-500">
                      +91 {log.parentPhone} • {log.status}
                    </p>
                  </div>
                  <a
                    href={buildWhatsAppDeepLink(log.parentPhone, log.content)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-emerald-700"
                  >
                    WhatsApp
                    <ExternalLink className="h-3 w-3" />
                  </a>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      <div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-soft">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-5 py-4">
          <div className="flex items-center gap-2">
            <Award className="h-4 w-4 text-teal-600" />
            <h2 className="text-base font-semibold text-navy-900">Uploaded Internal Exams</h2>
            <span className="rounded-md bg-slate-100 px-2 py-0.5 text-xs font-semibold text-slate-600">
              {filteredInternalExams.length}
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <select
              value={historySemesterFilter}
              onChange={(e) => setHistorySemesterFilter(e.target.value)}
              className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-semibold text-slate-700 outline-none focus:border-teal-500"
            >
              <option value="all">All Semesters</option>
              {SEMESTER_OPTIONS.map((sem) => (
                <option key={sem} value={sem}>
                  {sem}
                </option>
              ))}
            </select>
            <select
              value={historyExamFilter}
              onChange={(e) => setHistoryExamFilter(e.target.value)}
              className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-semibold text-slate-700 outline-none focus:border-teal-500"
            >
              <option value="all">All Internals</option>
              {ALL_EXAM_PRESETS.map((preset) => (
                <option key={preset} value={preset}>
                  {preset}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-100 bg-slate-50/70 text-xs font-semibold uppercase tracking-wider text-slate-500">
              <tr>
                <th className="px-5 py-3.5">Exam &amp; Subject</th>
                <th className="px-5 py-3.5">Semester &amp; Class</th>
                <th className="px-5 py-3.5">Date</th>
                <th className="px-5 py-3.5">Max / Passing</th>
                <th className="px-5 py-3.5">Obtained Summary</th>
                <th className="px-5 py-3.5">Status</th>
                <th className="px-5 py-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredInternalExams.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-5 py-10 text-center text-xs text-slate-500">
                    {internalExams.length === 0
                      ? "No internal exams uploaded yet. Fill marks above and save or end internal exam."
                      : "No internal exams match selected semester/exam filter."}
                  </td>
                </tr>
              ) : (
                filteredInternalExams.map((ex) => (
                  <tr key={ex.id} className="hover:bg-slate-50/70">
                    <td className="px-5 py-3.5">
                      <p className="font-semibold text-navy-900">{ex.examName}</p>
                      <p className="text-xs text-slate-500">{ex.subject}</p>
                    </td>
                    <td className="px-5 py-3.5">
                      {ex.semester ? (
                        <span className="mr-1.5 inline-flex items-center rounded-md bg-navy-900/10 px-2 py-0.5 text-[11px] font-semibold text-navy-900">
                          {ex.semester}
                        </span>
                      ) : null}
                      <span className="text-slate-700">{ex.batchName}</span>
                    </td>
                    <td className="px-5 py-3.5 text-xs text-slate-600">
                      {formatIndianDate(ex.examDate)}
                    </td>
                    <td className="px-5 py-3.5 tabular-nums text-xs font-semibold text-navy-900">
                      {ex.maxMarks} / {ex.passingMarks}
                    </td>
                    <td className="px-5 py-3.5 text-xs text-slate-600">
                      {(() => {
                        const scored = ex.marks.filter(
                          (m) => !m.absent && m.obtainedMarks !== null && m.obtainedMarks !== undefined
                        );
                        const passCnt = scored.filter(
                          (m) => Number(m.obtainedMarks) >= ex.passingMarks
                        ).length;
                        const failCnt = scored.length - passCnt;
                        const avgNum =
                          scored.length > 0
                            ? Math.round(
                                (scored.reduce((a, m) => a + Number(m.obtainedMarks || 0), 0) /
                                  scored.length) *
                                  10
                              ) / 10
                            : null;
                        return (
                          <>
                            <span>
                              {avgNum !== null ? `Avg ${avgNum}/${ex.maxMarks}` : `${ex.marks.length} students`}
                            </span>
                            {scored.length > 0 ? (
                              <span className="ml-1.5 font-semibold">
                                • <span className="text-emerald-700">{passCnt}P</span>/
                                <span className="text-rose-600">{failCnt}F</span>
                              </span>
                            ) : null}
                            {ex.notifiedCount > 0 ? (
                              <span className="ml-1.5 text-emerald-700 font-medium">
                                ({ex.notifiedCount} sent)
                              </span>
                            ) : null}
                          </>
                        );
                      })()}
                    </td>
                    <td className="px-5 py-3.5">
                      <div className="flex flex-col items-start gap-1">
                        <StatusBadge
                          label={ex.status}
                          tone={ex.status === "Completed" ? "emerald" : "amber"}
                        />
                        <span className="inline-flex items-center gap-1 text-[11px] font-medium text-teal-700">
                          <FileText className="h-3 w-3" />
                          PDF Sent to Principal
                        </span>
                      </div>
                    </td>
                    <td className="px-5 py-3.5 text-right whitespace-nowrap space-x-2">
                      <button
                        type="button"
                        disabled={downloadingPdfId === ex.id}
                        onClick={() => void handleDownloadExamPdf(ex)}
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 disabled:opacity-60"
                      >
                        <Download className="h-3.5 w-3.5 text-navy-900" />
                        {downloadingPdfId === ex.id ? "..." : "PDF"}
                      </button>
                      <button
                        type="button"
                        onClick={() => loadExamForEdit(ex)}
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-semibold text-navy-900 hover:bg-slate-50"
                      >
                        <ClipboardCheck className="h-3.5 w-3.5 text-teal-600" />
                        Edit
                      </button>
                      <button
                        type="button"
                        disabled={resendingId === ex.id}
                        onClick={() => handleResend(ex.id)}
                        className="inline-flex items-center gap-1 rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1.5 text-xs font-semibold text-emerald-700 hover:bg-emerald-100 disabled:opacity-60"
                      >
                        <MessageSquare className="h-3.5 w-3.5" />
                        {resendingId === ex.id
                          ? "Sending..."
                          : ex.status === "Completed"
                            ? "Resend Marks"
                            : "End & Notify"}
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteInternalExam(ex.id)}
                        title="Delete exam"
                        className="inline-flex items-center rounded-lg border border-rose-200 p-1.5 text-rose-600 hover:bg-rose-50"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
