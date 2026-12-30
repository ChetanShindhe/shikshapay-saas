"use client";

import React, { useMemo, useState } from "react";
import {
  CheckCircle2,
  ClipboardList,
  Clock,
  Download,
  Eye,
  FileText,
  Printer,
  RefreshCw,
  Search,
  Users,
} from "lucide-react";
import { StatCard, EmptyState } from "@/components/ui/StatCard";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { Modal } from "@/components/ui/Modal";
import { useApp } from "@/context/AppContext";
import { downloadPdfFromApi } from "@/lib/api";
import {
  EXTRA_EXAM_OPTIONS,
  INTERNAL_EXAM_OPTIONS,
  SEMESTER_OPTIONS,
  formatIndianDate,
} from "@/lib/format";
import { usePrincipalPortal } from "@/lib/usePrincipalPortal";
import type { InternalExam } from "@/types";

export default function PrincipalMarksPage() {
  const { showToast } = useApp();
  const { data, loading, error, reload } = usePrincipalPortal("all");
  const [search, setSearch] = useState("");
  const [semesterFilter, setSemesterFilter] = useState("all");
  const [examFilter, setExamFilter] = useState("all");
  const [teacherFilter, setTeacherFilter] = useState("all");
  const [batchFilter, setBatchFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState<"all" | "Completed" | "Draft">("all");
  const [selectedExam, setSelectedExam] = useState<InternalExam | null>(null);
  const [selectedClassPdfKey, setSelectedClassPdfKey] = useState<string | null>(null);
  const [downloadingPdfKey, setDownloadingPdfKey] = useState<string | null>(null);

  const exams = data?.internalExams || [];

  const teacherOptions = useMemo(() => {
    const set = new Set<string>();
    (data?.teachers || []).forEach((t) => {
      if (t.name) set.add(t.name);
    });
    exams.forEach((e) => {
      if (e.teacherName) set.add(e.teacherName);
    });
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [data?.teachers, exams]);

  const batchOptions = useMemo(() => {
    const set = new Set<string>();
    exams.forEach((e) => {
      if (e.batchName) set.add(e.batchName);
    });
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [exams]);

  const examNameOptions = useMemo(() => {
    const preset: string[] = [...INTERNAL_EXAM_OPTIONS, ...EXTRA_EXAM_OPTIONS];
    const extra = new Set<string>();
    exams.forEach((e) => {
      if (e.examName && !preset.includes(e.examName)) {
        extra.add(e.examName);
      }
    });
    return [...preset, ...Array.from(extra).sort((a, b) => a.localeCompare(b))];
  }, [exams]);

  const filteredExams = useMemo(() => {
    const q = search.trim().toLowerCase();
    return exams.filter((exam) => {
      if (semesterFilter !== "all" && (exam.semester || "").trim() !== semesterFilter) {
        return false;
      }
      if (examFilter !== "all" && exam.examName.trim() !== examFilter) return false;
      if (teacherFilter !== "all" && exam.teacherName !== teacherFilter) return false;
      if (batchFilter !== "all" && exam.batchName !== batchFilter) return false;
      if (statusFilter !== "all" && exam.status !== statusFilter) return false;
      if (!q) return true;
      const matchesMeta =
        exam.examName.toLowerCase().includes(q) ||
        (exam.semester || "").toLowerCase().includes(q) ||
        exam.subject.toLowerCase().includes(q) ||
        exam.teacherName.toLowerCase().includes(q) ||
        exam.batchName.toLowerCase().includes(q);
      const matchesStudent = exam.marks.some(
        (m) =>
          m.studentName.toLowerCase().includes(q) ||
          m.parentPhone.toLowerCase().includes(q)
      );
      return matchesMeta || matchesStudent;
    });
  }, [exams, semesterFilter, examFilter, teacherFilter, batchFilter, statusFilter, search]);

  const stats = useMemo(() => {
    let completed = 0;
    let draft = 0;
    let totalEntries = 0;
    let totalSent = 0;
    filteredExams.forEach((ex) => {
      if (ex.status === "Completed") completed += 1;
      else draft += 1;
      totalEntries += ex.marks.length;
      totalSent += Number(ex.notifiedCount || 0);
    });
    return { completed, draft, totalEntries, totalSent };
  }, [filteredExams]);

  const selectedMetrics = useMemo(() => {
    if (!selectedExam) return null;
    let passCount = 0;
    let failCount = 0;
    let absentCount = 0;
    let highest = 0;
    let sum = 0;
    let scoredCount = 0;

    selectedExam.marks.forEach((m) => {
      if (m.absent) {
        absentCount += 1;
        return;
      }
      if (m.obtainedMarks !== null && m.obtainedMarks !== undefined) {
        const val = Number(m.obtainedMarks);
        scoredCount += 1;
        sum += val;
        if (val > highest) highest = val;
        if (val >= selectedExam.passingMarks) passCount += 1;
        else failCount += 1;
      }
    });

    const avgMarks = scoredCount > 0 ? Math.round((sum / scoredCount) * 10) / 10 : 0;
    const avgPct =
      scoredCount > 0 && selectedExam.maxMarks > 0
        ? Math.round((sum / (scoredCount * selectedExam.maxMarks)) * 100)
        : 0;

    return { passCount, failCount, absentCount, highest, avgMarks, avgPct };
  }, [selectedExam]);

  const classWiseGroups = useMemo(() => {
    const groups = new Map<
      string,
      {
        key: string;
        batchId: string;
        batchName: string;
        teachers: string[];
        semesters: string[];
        exams: InternalExam[];
        latestSentAt: string;
        passCount: number;
        failCount: number;
        absentCount: number;
        uniqueStudentIds: Set<string>;
      }
    >();

    for (const exam of filteredExams) {
      const key = `${exam.batchId || ""}::${exam.batchName.trim().toLowerCase()}`;
      let grp = groups.get(key);
      if (!grp) {
        grp = {
          key,
          batchId: exam.batchId,
          batchName: exam.batchName,
          teachers: [],
          semesters: [],
          exams: [],
          latestSentAt: "",
          passCount: 0,
          failCount: 0,
          absentCount: 0,
          uniqueStudentIds: new Set<string>(),
        };
        groups.set(key, grp);
      }

      grp.exams.push(exam);
      if (exam.teacherName && !grp.teachers.includes(exam.teacherName)) {
        grp.teachers.push(exam.teacherName);
      }
      if (exam.semester && !grp.semesters.includes(exam.semester)) {
        grp.semesters.push(exam.semester);
      }
      const sentTime = exam.pdfSentAt || exam.publishedAt || exam.examDate || "";
      if (sentTime > grp.latestSentAt) {
        grp.latestSentAt = sentTime;
      }

      for (const m of exam.marks) {
        grp.uniqueStudentIds.add(m.studentId);
        if (m.absent) {
          grp.absentCount += 1;
        } else if (m.obtainedMarks !== null && m.obtainedMarks !== undefined) {
          if (Number(m.obtainedMarks) >= exam.passingMarks) grp.passCount += 1;
          else grp.failCount += 1;
        }
      }
    }

    return Array.from(groups.values()).sort((a, b) =>
      a.batchName.localeCompare(b.batchName)
    );
  }, [filteredExams]);

  const activeClassPdfGroup = useMemo(
    () => classWiseGroups.find((g) => g.key === selectedClassPdfKey) || null,
    [classWiseGroups, selectedClassPdfKey]
  );

  const handleDownloadPdf = async (
    key: string,
    queryParams: Record<string, string>,
    fallbackName: string
  ) => {
    setDownloadingPdfKey(key);
    try {
      const qs = new URLSearchParams();
      for (const [k, v] of Object.entries(queryParams)) {
        if (v && v !== "all") qs.set(k, v);
      }
      const filename = await downloadPdfFromApi(
        `/api/principal/marks/pdf?${qs.toString()}`,
        `${fallbackName.replace(/\s+/g, "_")}.pdf`
      );
      showToast({
        title: "Class-Wise PDF Downloaded",
        description: filename,
        variant: "success",
      });
    } catch (err) {
      showToast({
        title: "PDF Download Failed",
        description: err instanceof Error ? err.message : "Could not generate PDF.",
        variant: "error",
      });
    } finally {
      setDownloadingPdfKey(null);
    }
  };

  const hasActiveFilters =
    search !== "" ||
    semesterFilter !== "all" ||
    examFilter !== "all" ||
    teacherFilter !== "all" ||
    batchFilter !== "all" ||
    statusFilter !== "all";

  if (loading && !data) {
    return (
      <div className="space-y-4">
        <div className="h-24 animate-pulse rounded-2xl border border-slate-200 bg-white" />
        <div className="h-72 animate-pulse rounded-2xl border border-slate-200 bg-white" />
      </div>
    );
  }

  if (error && !data) {
    return (
      <div className="rounded-2xl border border-rose-200 bg-white p-8 text-center">
        <p className="text-base font-semibold text-rose-700">{error}</p>
        <button
          type="button"
          onClick={() => void reload()}
          className="mt-4 inline-flex items-center gap-2 rounded-xl bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800"
        >
          <RefreshCw className="h-4 w-4" />
          Retry
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900 sm:text-2xl">
            All Teachers Internal Marks
          </h1>
          <p className="mt-0.5 text-sm text-slate-500">
            Inspect internal exam marksheets across every teacher, subject, and class in{" "}
            <span className="font-medium text-slate-700">
              {data?.college.name || "your college"}
            </span>
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {filteredExams.length > 0 && (
            <button
              type="button"
              disabled={downloadingPdfKey === "all-classes"}
              onClick={() =>
                void handleDownloadPdf(
                  "all-classes",
                  {
                    batchName: batchFilter,
                    semester: semesterFilter,
                    teacherName: teacherFilter,
                    examName: examFilter,
                    status: statusFilter,
                  },
                  "All_Classes_Internal_Marks"
                )
              }
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-2 text-sm font-semibold text-white shadow-sm hover:bg-emerald-700 disabled:opacity-60"
            >
              <Download className="h-4 w-4" />
              {downloadingPdfKey === "all-classes"
                ? "Generating PDF..."
                : "Download Class-Wise PDF (All)"}
            </button>
          )}
          <button
            type="button"
            onClick={() => void reload()}
            disabled={loading}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-60"
          >
            <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
            Refresh Marks
          </button>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          title="Internal Exams"
          value={filteredExams.length}
          subtitle="Matching current filters"
          icon={ClipboardList}
          tone="navy"
        />
        <StatCard
          title="Completed & Sent"
          value={stats.completed}
          subtitle={`${stats.totalSent} WhatsApp reports sent`}
          icon={CheckCircle2}
          tone="emerald"
        />
        <StatCard
          title="Draft Pending"
          value={stats.draft}
          subtitle="Awaiting final submission"
          icon={Clock}
          tone="amber"
        />
        <StatCard
          title="Student Records"
          value={stats.totalEntries}
          subtitle="Total marksheet entries"
          icon={Users}
          tone="teal"
        />
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
        <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-6">
          <div className="relative lg:col-span-2">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search exam, semester, subject, teacher, student..."
              className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-emerald-600 focus:bg-white focus:outline-none"
            />
          </div>

          <select
            value={semesterFilter}
            onChange={(e) => setSemesterFilter(e.target.value)}
            className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-800 focus:border-emerald-600 focus:bg-white focus:outline-none"
          >
            <option value="all">All Semesters</option>
            {SEMESTER_OPTIONS.map((sem) => (
              <option key={sem} value={sem}>
                {sem}
              </option>
            ))}
          </select>

          <select
            value={examFilter}
            onChange={(e) => setExamFilter(e.target.value)}
            className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-800 focus:border-emerald-600 focus:bg-white focus:outline-none"
          >
            <option value="all">All Internals (1st–5th)</option>
            {examNameOptions.map((name) => (
              <option key={name} value={name}>
                {name}
              </option>
            ))}
          </select>

          <select
            value={teacherFilter}
            onChange={(e) => setTeacherFilter(e.target.value)}
            className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-800 focus:border-emerald-600 focus:bg-white focus:outline-none"
          >
            <option value="all">All Teachers</option>
            {teacherOptions.map((name) => (
              <option key={name} value={name}>
                {name}
              </option>
            ))}
          </select>

          <div className="flex items-center gap-2">
            <select
              value={batchFilter}
              onChange={(e) => setBatchFilter(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-800 focus:border-emerald-600 focus:bg-white focus:outline-none"
            >
              <option value="all">All Classes</option>
              {batchOptions.map((b) => (
                <option key={b} value={b}>
                  {b}
                </option>
              ))}
            </select>
            <select
              value={statusFilter}
              onChange={(e) =>
                setStatusFilter(e.target.value as "all" | "Completed" | "Draft")
              }
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-800 focus:border-emerald-600 focus:bg-white focus:outline-none"
            >
              <option value="all">All Status</option>
              <option value="Completed">Completed</option>
              <option value="Draft">Draft</option>
            </select>
            {hasActiveFilters ? (
              <button
                type="button"
                onClick={() => {
                  setSearch("");
                  setSemesterFilter("all");
                  setExamFilter("all");
                  setTeacherFilter("all");
                  setBatchFilter("all");
                  setStatusFilter("all");
                }}
                className="shrink-0 rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50"
              >
                Reset
              </button>
            ) : null}
          </div>
        </div>
      </div>

      {classWiseGroups.length > 0 && (
        <div className="rounded-2xl border border-emerald-200 bg-white p-5 shadow-sm space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
                <FileText className="h-5 w-5" />
              </div>
              <div>
                <h2 className="text-base font-bold text-slate-900">
                  Class-Wise PDF Marksheets (Received from Teachers)
                </h2>
                <p className="text-xs text-slate-500">
                  Automatically grouped class-wise whenever teachers enter internal marks. Download or preview any class PDF below.
                </p>
              </div>
            </div>
            <span className="rounded-lg bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-800">
              {classWiseGroups.length} Class Report{classWiseGroups.length > 1 ? "s" : ""} Ready
            </span>
          </div>

          <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
            {classWiseGroups.map((grp) => (
              <div
                key={grp.key}
                className="flex flex-col justify-between rounded-xl border border-slate-200 bg-slate-50/70 p-4"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <h3 className="truncate text-sm font-bold text-slate-900">
                        {grp.batchName}
                      </h3>
                      <p className="mt-0.5 truncate text-xs text-slate-500">
                        {grp.teachers.join(", ")}
                        {grp.semesters.length > 0 ? ` • ${grp.semesters.join(", ")}` : ""}
                      </p>
                    </div>
                    <StatusBadge label="PDF Ready" tone="emerald" dot />
                  </div>

                  <div className="mt-3 flex flex-wrap items-center gap-2 text-xs text-slate-600">
                    <span className="rounded-md border border-slate-200 bg-white px-2 py-0.5 font-semibold text-slate-800">
                      {grp.exams.length} Exam{grp.exams.length > 1 ? "s" : ""}
                    </span>
                    <span className="rounded-md border border-slate-200 bg-white px-2 py-0.5">
                      {grp.uniqueStudentIds.size} Students
                    </span>
                    <span className="font-semibold text-emerald-700">{grp.passCount}P</span>
                    <span className="font-semibold text-rose-600">{grp.failCount}F</span>
                    {grp.absentCount > 0 ? (
                      <span className="text-slate-500">{grp.absentCount}A</span>
                    ) : null}
                  </div>
                </div>

                <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-slate-200/80 pt-3">
                  <button
                    type="button"
                    disabled={downloadingPdfKey === grp.key}
                    onClick={() =>
                      void handleDownloadPdf(
                        grp.key,
                        {
                          batchId: grp.batchId,
                          semester: semesterFilter,
                          teacherName: teacherFilter,
                          examName: examFilter,
                          status: statusFilter,
                        },
                        `${grp.batchName}_Class_Wise_Internal_Marks`
                      )
                    }
                    className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-800 disabled:opacity-60"
                  >
                    <Download className="h-3.5 w-3.5" />
                    {downloadingPdfKey === grp.key ? "Generating..." : "Download Class PDF"}
                  </button>
                  <button
                    type="button"
                    onClick={() => setSelectedClassPdfKey(grp.key)}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                  >
                    <Eye className="h-3.5 w-3.5" />
                    View PDF Sheet
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="rounded-2xl border border-slate-200 bg-white shadow-sm">
        {filteredExams.length === 0 ? (
          <div className="p-8">
            <EmptyState
              icon={ClipboardList}
              title={
                exams.length === 0
                  ? "No internal marks uploaded by linked teachers yet"
                  : "No internal exams match your filters"
              }
              description={
                exams.length === 0
                  ? "Once your college teachers save or complete an internal exam in their Internal Marks module, it will appear here."
                  : "Try clearing the search query or selecting All Teachers / All Status."
              }
            />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-6 py-3">Exam & Subject</th>
                  <th className="px-6 py-3">Teacher & Class</th>
                  <th className="px-6 py-3">Date</th>
                  <th className="px-6 py-3">Pass / Fail / Abs</th>
                  <th className="px-6 py-3">Class Avg</th>
                  <th className="px-6 py-3">Mobile Alerts</th>
                  <th className="px-6 py-3">Status</th>
                  <th className="px-6 py-3 text-right">Marksheet</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredExams.map((exam) => {
                  let pass = 0;
                  let fail = 0;
                  let abs = 0;
                  let sum = 0;
                  let scored = 0;
                  exam.marks.forEach((m) => {
                    if (m.absent) {
                      abs += 1;
                    } else if (m.obtainedMarks !== null && m.obtainedMarks !== undefined) {
                      const val = Number(m.obtainedMarks);
                      scored += 1;
                      sum += val;
                      if (val >= exam.passingMarks) pass += 1;
                      else fail += 1;
                    }
                  });
                  const avgPct =
                    scored > 0 && exam.maxMarks > 0
                      ? Math.round((sum / (scored * exam.maxMarks)) * 100)
                      : null;

                  return (
                    <tr key={exam.id} className="hover:bg-slate-50/70">
                      <td className="px-6 py-3.5">
                        <p className="font-semibold text-slate-900">{exam.examName}</p>
                        <p className="text-xs text-slate-500">
                          {exam.subject} • Max {exam.maxMarks} (Pass {exam.passingMarks})
                        </p>
                      </td>
                      <td className="px-6 py-3.5">
                        <p className="font-medium text-slate-800">{exam.teacherName}</p>
                        <p className="text-xs text-slate-500">
                          {exam.semester ? (
                            <span className="mr-1.5 inline-flex rounded bg-slate-100 px-1.5 py-0.5 font-semibold text-slate-700">
                              {exam.semester}
                            </span>
                          ) : null}
                          {exam.batchName}
                          {exam.academicYear ? ` (${exam.academicYear})` : ""}
                        </p>
                      </td>
                      <td className="px-6 py-3.5 text-xs text-slate-600">
                        {formatIndianDate(exam.examDate)}
                      </td>
                      <td className="px-6 py-3.5 text-xs font-medium">
                        <span className="text-emerald-700">{pass}P</span>
                        <span className="mx-1 text-slate-300">/</span>
                        <span className="text-rose-600">{fail}F</span>
                        <span className="mx-1 text-slate-300">/</span>
                        <span className="text-slate-500">{abs}A</span>
                        <span className="ml-1.5 text-slate-400">({exam.marks.length})</span>
                      </td>
                      <td className="px-6 py-3.5 font-semibold text-slate-800">
                        {avgPct !== null ? `${avgPct}%` : "—"}
                      </td>
                      <td className="px-6 py-3.5 text-xs text-slate-600">
                        {exam.notifiedCount > 0 ? `${exam.notifiedCount} sent` : "Not sent"}
                      </td>
                      <td className="px-6 py-3.5">
                        <div className="flex flex-col items-start gap-1">
                          <StatusBadge
                            label={exam.status}
                            tone={exam.status === "Completed" ? "emerald" : "amber"}
                            dot
                          />
                          <span className="text-[11px] font-medium text-emerald-700">
                            {exam.pdfReportNo || "PDF Ready"}
                          </span>
                        </div>
                      </td>
                      <td className="px-6 py-3.5 text-right whitespace-nowrap space-x-2">
                        <button
                          type="button"
                          disabled={downloadingPdfKey === exam.id}
                          onClick={() =>
                            void handleDownloadPdf(
                              exam.id,
                              { examId: exam.id },
                              `${exam.batchName}_${exam.examName}_${exam.subject}`
                            )
                          }
                          className="inline-flex items-center gap-1 rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1.5 text-xs font-semibold text-emerald-800 hover:bg-emerald-100 disabled:opacity-60"
                        >
                          <Download className="h-3.5 w-3.5" />
                          {downloadingPdfKey === exam.id ? "..." : "PDF"}
                        </button>
                        <button
                          type="button"
                          onClick={() => setSelectedExam(exam)}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                        >
                          <Eye className="h-3.5 w-3.5" />
                          View Marks
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <Modal
        open={Boolean(selectedExam)}
        onClose={() => setSelectedExam(null)}
        title={
          selectedExam
            ? `${selectedExam.examName} — ${selectedExam.subject}`
            : "Internal Marksheet"
        }
        description={
          selectedExam
            ? `${selectedExam.teacherName}${selectedExam.semester ? ` • ${selectedExam.semester}` : ""} • ${selectedExam.batchName} • Exam Date: ${formatIndianDate(selectedExam.examDate)}`
            : undefined
        }
        size="xl"
      >
        {selectedExam && selectedMetrics ? (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3">
              <div className="flex flex-wrap items-center gap-4 text-xs">
                <span>
                  Max Marks:{" "}
                  <strong className="text-slate-900">{selectedExam.maxMarks}</strong>
                </span>
                <span>
                  Passing:{" "}
                  <strong className="text-slate-900">{selectedExam.passingMarks}</strong>
                </span>
                <span>
                  Highest:{" "}
                  <strong className="text-emerald-700">{selectedMetrics.highest}</strong>
                </span>
                <span>
                  Average:{" "}
                  <strong className="text-slate-900">
                    {selectedMetrics.avgMarks} ({selectedMetrics.avgPct}%)
                  </strong>
                </span>
                <span className="text-emerald-700 font-semibold">
                  Pass: {selectedMetrics.passCount}
                </span>
                <span className="text-rose-600 font-semibold">
                  Fail: {selectedMetrics.failCount}
                </span>
                <span className="text-slate-500 font-semibold">
                  Absent: {selectedMetrics.absentCount}
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-2 print:hidden">
                <button
                  type="button"
                  disabled={downloadingPdfKey === `modal-${selectedExam.id}`}
                  onClick={() =>
                    void handleDownloadPdf(
                      `modal-${selectedExam.id}`,
                      { examId: selectedExam.id },
                      `${selectedExam.batchName}_${selectedExam.examName}_${selectedExam.subject}`
                    )
                  }
                  className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-800 disabled:opacity-60"
                >
                  <Download className="h-3.5 w-3.5" />
                  {downloadingPdfKey === `modal-${selectedExam.id}` ? "Generating..." : "Download PDF"}
                </button>
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                >
                  <Printer className="h-3.5 w-3.5" />
                  Print Marksheet
                </button>
              </div>
            </div>

            <div className="overflow-x-auto rounded-xl border border-slate-200">
              <table className="w-full text-left text-sm">
                  <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-500">
                    <tr>
                      <th className="px-4 py-2.5">Student</th>
                      <th className="px-4 py-2.5">Registered Mobile</th>
                      <th className="px-4 py-2.5">Obtained Marks</th>
                      <th className="px-4 py-2.5">%</th>
                      <th className="px-4 py-2.5">Result</th>
                      <th className="px-4 py-2.5">Remarks</th>
                    </tr>
                  </thead>
                <tbody className="divide-y divide-slate-100">
                  {selectedExam.marks.map((entry) => {
                    const marksNum =
                      entry.obtainedMarks !== null && entry.obtainedMarks !== undefined
                        ? Number(entry.obtainedMarks)
                        : null;
                    const pct =
                      !entry.absent && marksNum !== null && selectedExam.maxMarks > 0
                        ? Math.round((marksNum / selectedExam.maxMarks) * 100)
                        : null;
                    const resultLabel = entry.absent
                      ? "Absent"
                      : marksNum === null
                        ? "Pending"
                        : marksNum >= selectedExam.passingMarks
                          ? "Pass"
                          : "Fail";
                    const resultTone =
                      resultLabel === "Pass"
                        ? "emerald"
                        : resultLabel === "Fail"
                          ? "rose"
                          : resultLabel === "Absent"
                            ? "slate"
                            : "amber";

                    return (
                      <tr key={entry.studentId} className="hover:bg-slate-50/60">
                        <td className="px-4 py-2.5 font-medium text-slate-900">
                          {entry.studentName}
                        </td>
                        <td className="px-4 py-2.5 text-xs text-slate-600">
                          {entry.parentPhone || "—"}
                          {entry.parentName ? ` (${entry.parentName})` : ""}
                        </td>
                        <td className="px-4 py-2.5 font-semibold text-slate-800">
                          {entry.absent
                            ? "AB"
                            : marksNum !== null
                              ? `${marksNum} / ${selectedExam.maxMarks}`
                              : "—"}
                        </td>
                        <td className="px-4 py-2.5 text-slate-600">
                          {pct !== null ? `${pct}%` : "—"}
                        </td>
                        <td className="px-4 py-2.5">
                          <StatusBadge label={resultLabel} tone={resultTone} />
                        </td>
                        <td className="px-4 py-2.5 text-xs text-slate-500">
                          {entry.remarks || "—"}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        ) : null}
      </Modal>
      <Modal
        open={Boolean(activeClassPdfGroup)}
        onClose={() => setSelectedClassPdfKey(null)}
        title={
          activeClassPdfGroup
            ? `${activeClassPdfGroup.batchName} — Class-Wise Internal Marks PDF`
            : "Class-Wise PDF"
        }
        description={
          activeClassPdfGroup
            ? `${data?.college.name || "College"} • ${activeClassPdfGroup.exams.length} Internal Exam(s) • Faculty: ${activeClassPdfGroup.teachers.join(", ")}`
            : undefined
        }
        size="xl"
      >
        {activeClassPdfGroup ? (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 print:hidden">
              <div className="text-xs text-slate-600">
                Class-Wise Official PDF Preview • Pass:{" "}
                <strong className="text-emerald-700">{activeClassPdfGroup.passCount}</strong> • Fail:{" "}
                <strong className="text-rose-600">{activeClassPdfGroup.failCount}</strong> • Absent:{" "}
                <strong className="text-slate-700">{activeClassPdfGroup.absentCount}</strong>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={downloadingPdfKey === `viewer-${activeClassPdfGroup.key}`}
                  onClick={() =>
                    void handleDownloadPdf(
                      `viewer-${activeClassPdfGroup.key}`,
                      {
                        batchId: activeClassPdfGroup.batchId,
                        semester: semesterFilter,
                        teacherName: teacherFilter,
                        examName: examFilter,
                        status: statusFilter,
                      },
                      `${activeClassPdfGroup.batchName}_Class_Wise_Internal_Marks`
                    )
                  }
                  className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-60"
                >
                  <Download className="h-3.5 w-3.5" />
                  {downloadingPdfKey === `viewer-${activeClassPdfGroup.key}`
                    ? "Downloading..."
                    : "Download .PDF"}
                </button>
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                >
                  <Printer className="h-3.5 w-3.5" />
                  Print
                </button>
              </div>
            </div>

            {activeClassPdfGroup.exams.map((exam) => (
              <div
                key={exam.id}
                className="overflow-hidden rounded-xl border border-slate-200 bg-white"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-slate-900 px-4 py-3 text-white">
                  <div>
                    <p className="text-sm font-bold">
                      {exam.examName} — {exam.subject}
                    </p>
                    <p className="text-xs text-slate-300">
                      {exam.batchName}
                      {exam.semester ? ` (${exam.semester})` : ""} • Faculty: {exam.teacherName} • Date: {formatIndianDate(exam.examDate)}
                    </p>
                  </div>
                  <div className="text-right text-xs text-slate-200">
                    <p>
                      Max: <strong>{exam.maxMarks}</strong> • Pass: <strong>{exam.passingMarks}</strong>
                    </p>
                    <p className="text-[11px] text-emerald-300">{exam.pdfReportNo || "PDF Ready"}</p>
                  </div>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="border-b border-slate-200 bg-slate-50 font-semibold uppercase tracking-wide text-slate-500">
                      <tr>
                        <th className="px-4 py-2">Student</th>
                        <th className="px-4 py-2">Mobile</th>
                        <th className="px-4 py-2">Obtained Marks</th>
                        <th className="px-4 py-2">Passing</th>
                        <th className="px-4 py-2">Result</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {exam.marks.map((entry) => {
                        const val =
                          !entry.absent &&
                          entry.obtainedMarks !== null &&
                          entry.obtainedMarks !== undefined
                            ? Number(entry.obtainedMarks)
                            : null;
                        const resultLabel = entry.absent
                          ? "Absent"
                          : val === null
                            ? "Pending"
                            : val >= exam.passingMarks
                              ? "Pass"
                              : "Fail";
                        const resultTone =
                          resultLabel === "Pass"
                            ? "emerald"
                            : resultLabel === "Fail"
                              ? "rose"
                              : resultLabel === "Absent"
                                ? "slate"
                                : "amber";
                        return (
                          <tr key={entry.studentId}>
                            <td className="px-4 py-2 font-medium text-slate-900">
                              {entry.studentName}
                            </td>
                            <td className="px-4 py-2 text-slate-600">
                              {entry.parentPhone || "—"}
                            </td>
                            <td className="px-4 py-2 font-semibold text-slate-800">
                              {entry.absent ? "AB" : val !== null ? `${val} / ${exam.maxMarks}` : "—"}
                            </td>
                            <td className="px-4 py-2 text-slate-500">{exam.passingMarks}</td>
                            <td className="px-4 py-2">
                              <StatusBadge label={resultLabel} tone={resultTone} />
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            ))}
          </div>
        ) : null}
      </Modal>
    </div>
  );
}
