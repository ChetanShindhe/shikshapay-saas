"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  ArrowUpRight,
  BookOpen,
  Building2,
  CalendarCheck2,
  Check,
  ClipboardList,
  Copy,
  Download,
  FileText,
  GraduationCap,
  RefreshCw,
  UserPlus,
  Users,
} from "lucide-react";
import { StatCard, EmptyState } from "@/components/ui/StatCard";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { useApp } from "@/context/AppContext";
import { apiFetch, downloadPdfFromApi } from "@/lib/api";
import { formatIndianDate } from "@/lib/format";
import { usePrincipalPortal } from "@/lib/usePrincipalPortal";

export default function PrincipalOverviewPage() {
  const { showToast } = useApp();
  const { data, loading, error, reload } = usePrincipalPortal("all");
  const [teacherUsername, setTeacherUsername] = useState("");
  const [linking, setLinking] = useState(false);
  const [copiedCode, setCopiedCode] = useState(false);
  const [downloadingPdfKey, setDownloadingPdfKey] = useState<string | null>(null);

  const handleDownloadExamPdf = async (examId: string, label: string) => {
    setDownloadingPdfKey(examId);
    try {
      const safeName = `${label}.pdf`.replace(/\s+/g, "_");
      const filename = await downloadPdfFromApi(
        `/api/principal/marks/pdf?examId=${encodeURIComponent(examId)}`,
        safeName
      );
      showToast({
        title: "Class-Wise PDF Downloaded",
        description: filename,
        variant: "success",
      });
    } catch (err) {
      showToast({
        title: "PDF Download Failed",
        description: err instanceof Error ? err.message : "Could not download PDF.",
        variant: "error",
      });
    } finally {
      setDownloadingPdfKey(null);
    }
  };

  const handleCopyCode = async () => {
    const code = data?.college.code || "";
    if (!code) return;
    try {
      await navigator.clipboard.writeText(code);
      setCopiedCode(true);
      showToast({
        title: "College code copied",
        description: `Code ${code} copied to clipboard.`,
        variant: "success",
      });
      setTimeout(() => setCopiedCode(false), 2000);
    } catch {
      showToast({
        title: "College code",
        description: `Share code: ${code}`,
        variant: "info",
      });
    }
  };

  const handleLinkTeacher = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = teacherUsername.trim();
    if (!trimmed) {
      showToast({
        title: "Username required",
        description: "Please enter the teacher's username.",
        variant: "error",
      });
      return;
    }
    setLinking(true);
    try {
      const res = await apiFetch<{
        teacher: { id: string; username: string; name: string; instituteName: string };
      }>("/api/principal/link-teacher", {
        method: "POST",
        body: JSON.stringify({ username: trimmed }),
      });
      showToast({
        title: "Teacher linked",
        description: `Linked ${res.teacher.name} (@${res.teacher.username}) to your college.`,
        variant: "success",
      });
      setTeacherUsername("");
      await reload();
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Could not link teacher";
      showToast({
        title: "Could not link teacher",
        description: msg,
        variant: "error",
      });
    } finally {
      setLinking(false);
    }
  };

  if (loading && !data) {
    return (
      <div className="space-y-6">
        <div className="h-36 animate-pulse rounded-2xl border border-slate-200 bg-white" />
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          {[0, 1, 2, 3, 4].map((idx) => (
            <div
              key={idx}
              className="h-28 animate-pulse rounded-2xl border border-slate-200 bg-white"
            />
          ))}
        </div>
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

  const college = data?.college || {
    name: "College Portal",
    code: "",
    city: "",
    principalName: "",
  };
  const summary = data?.summary || {
    teacherCount: 0,
    classCount: 0,
    studentCount: 0,
    completedExamsCount: 0,
    totalExamsCount: 0,
    overallAttendancePct: null,
  };
  const teachers = data?.teachers || [];
  const internalExams = data?.internalExams || [];
  const classAttendance = data?.classAttendance || [];

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex items-start gap-4">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-700">
              <Building2 className="h-6 w-6" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2.5">
                <h1 className="text-xl font-bold text-slate-900 sm:text-2xl">
                  {college.name}
                </h1>
                {college.code ? (
                  <button
                    type="button"
                    onClick={() => void handleCopyCode()}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-800 hover:bg-emerald-100"
                  >
                    <span>Code: {college.code}</span>
                    {copiedCode ? (
                      <Check className="h-3.5 w-3.5 text-emerald-700" />
                    ) : (
                      <Copy className="h-3.5 w-3.5 text-emerald-700" />
                    )}
                  </button>
                ) : null}
              </div>
              <p className="mt-1 text-sm text-slate-500">
                Principal: <span className="font-medium text-slate-700">{college.principalName || "College Principal"}</span>
                {college.city ? ` • ${college.city}` : ""}
              </p>
              <p className="mt-1.5 text-xs text-slate-500">
                Teachers using the same College Name or College Code in Settings automatically appear here, or link any teacher below by username.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <form onSubmit={(e) => void handleLinkTeacher(e)} className="flex flex-wrap items-center gap-2">
              <input
                type="text"
                name="link_teacher_username"
                autoComplete="off"
                value={teacherUsername}
                onChange={(e) => setTeacherUsername(e.target.value)}
                placeholder="Teacher username"
                className="w-48 rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-emerald-600 focus:bg-white focus:outline-none sm:w-56"
              />
              <button
                type="submit"
                disabled={linking}
                className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-2 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-60"
              >
                <UserPlus className="h-4 w-4" />
                {linking ? "Linking..." : "Link Teacher"}
              </button>
            </form>
            <button
              type="button"
              onClick={() => void reload()}
              disabled={loading}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-60"
            >
              <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
              Refresh
            </button>
          </div>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <StatCard
          title="Linked Teachers"
          value={summary.teacherCount}
          subtitle="Active faculty accounts"
          icon={Users}
          tone="navy"
        />
        <StatCard
          title="Classes & Batches"
          value={summary.classCount}
          subtitle="Across all faculty"
          icon={GraduationCap}
          tone="teal"
        />
        <StatCard
          title="Total Students"
          value={summary.studentCount}
          subtitle="Enrolled in college"
          icon={BookOpen}
          tone="sky"
        />
        <StatCard
          title="Internal Exams"
          value={`${summary.completedExamsCount} / ${summary.totalExamsCount}`}
          subtitle="Completed / Total exams"
          icon={ClipboardList}
          tone="amber"
        />
        <StatCard
          title="Overall Attendance"
          value={
            summary.overallAttendancePct !== null
              ? `${summary.overallAttendancePct}%`
              : "0%"
          }
          subtitle="Cumulative across classes"
          icon={CalendarCheck2}
          tone="emerald"
        />
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-6 py-4">
          <div>
            <h2 className="text-base font-bold text-slate-900">College Faculty Directory</h2>
            <p className="text-xs text-slate-500">
              All teachers connected to {college.name} via College Code or College Name
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Link
              href="/principal/marks"
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              Internal Marks
              <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
            <Link
              href="/principal/attendance"
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              Class Attendance
              <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>

        {teachers.length === 0 ? (
          <div className="p-6">
            <EmptyState
              icon={Users}
              title="No teachers linked to this college yet"
              description={`Share College Code ${college.code || ""} with your teachers or enter a teacher's username above to view their internal marks and class-wise attendance.`}
            />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-6 py-3">Teacher</th>
                  <th className="px-6 py-3">Contact</th>
                  <th className="px-6 py-3">Classes</th>
                  <th className="px-6 py-3">Students</th>
                  <th className="px-6 py-3">Internals Uploaded</th>
                  <th className="px-6 py-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {teachers.map((t) => (
                  <tr key={t.id} className="hover:bg-slate-50/70">
                    <td className="px-6 py-3.5">
                      <p className="font-semibold text-slate-900">{t.name}</p>
                      <p className="text-xs text-slate-500">@{t.username}</p>
                    </td>
                    <td className="px-6 py-3.5 text-xs text-slate-600">
                      <p>{t.phone || "—"}</p>
                      <p className="text-slate-400">{t.email || ""}</p>
                    </td>
                    <td className="px-6 py-3.5 font-medium text-slate-800">{t.classCount}</td>
                    <td className="px-6 py-3.5 font-medium text-slate-800">{t.studentCount}</td>
                    <td className="px-6 py-3.5 font-medium text-slate-800">{t.examCount}</td>
                    <td className="px-6 py-3.5">
                      <StatusBadge
                        label={t.status || "Active"}
                        tone={t.status === "Suspended" ? "rose" : "emerald"}
                        dot
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
            <div>
              <h2 className="text-base font-bold text-slate-900">Recent Internal Exams</h2>
              <p className="text-xs text-slate-500">Latest marks uploaded across faculty</p>
            </div>
            <Link
              href="/principal/marks"
              className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 hover:text-emerald-800"
            >
              View All
              <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          </div>
          {internalExams.length === 0 ? (
            <div className="p-6">
              <EmptyState
                icon={ClipboardList}
                title="No internal exams uploaded yet"
                description="When linked teachers upload and end internal exams, marksheets appear here immediately."
              />
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {internalExams.slice(0, 5).map((exam) => {
                const scored = exam.marks.filter((m) => !m.absent && m.obtainedMarks !== null);
                const avg =
                  scored.length > 0 && exam.maxMarks > 0
                    ? Math.round(
                        (scored.reduce((acc, m) => acc + Number(m.obtainedMarks || 0), 0) /
                          (scored.length * exam.maxMarks)) *
                          100
                      )
                    : null;
                return (
                  <div
                    key={exam.id}
                    className="flex items-center justify-between gap-4 px-6 py-3.5 hover:bg-slate-50/70"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-slate-900">
                        {exam.examName} — {exam.subject}
                      </p>
                      <p className="truncate text-xs text-slate-500">
                        {exam.teacherName}
                        {exam.semester ? ` • ${exam.semester}` : ""} • {exam.batchName} •{" "}
                        {formatIndianDate(exam.examDate)}
                      </p>
                    </div>
                    <div className="flex shrink-0 items-center gap-2">
                      <span className="hidden text-xs font-semibold text-slate-700 sm:inline">
                        {avg !== null ? `${avg}% avg` : "—"}
                      </span>
                      <StatusBadge
                        label={exam.status}
                        tone={exam.status === "Completed" ? "emerald" : "amber"}
                        dot
                      />
                      <button
                        type="button"
                        disabled={downloadingPdfKey === exam.id}
                        onClick={() =>
                          void handleDownloadExamPdf(
                            exam.id,
                            `${exam.batchName}_${exam.examName}_${exam.subject}`
                          )
                        }
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-100 disabled:opacity-60"
                      >
                        <Download className="h-3.5 w-3.5 text-emerald-700" />
                        {downloadingPdfKey === exam.id ? "..." : "PDF"}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
            <div>
              <h2 className="text-base font-bold text-slate-900">Class-Wise Attendance Snapshot</h2>
              <p className="text-xs text-slate-500">Present vs absent ratio per batch</p>
            </div>
            <Link
              href="/principal/attendance"
              className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 hover:text-emerald-800"
            >
              View All
              <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          </div>
          {classAttendance.length === 0 ? (
            <div className="p-6">
              <EmptyState
                icon={CalendarCheck2}
                title="No classes recorded yet"
                description="Class-wise attendance percentages will appear as soon as linked teachers create batches and mark attendance."
              />
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {classAttendance.slice(0, 5).map((cls) => {
                const pct = cls.percentage;
                const barTone =
                  pct === null
                    ? "bg-slate-200"
                    : pct >= 75
                      ? "bg-emerald-500"
                      : pct >= 60
                        ? "bg-amber-500"
                        : "bg-rose-500";
                return (
                  <div key={cls.batchId} className="px-6 py-3.5">
                    <div className="flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-slate-900">
                          {cls.batchName}
                        </p>
                        <p className="truncate text-xs text-slate-500">
                          {cls.teacherName}
                          {cls.semester ? ` • ${cls.semester}` : ""} • {cls.totalStudents} students •{" "}
                          {cls.sessionsCount} sessions
                        </p>
                      </div>
                      <StatusBadge
                        label={pct !== null ? `${pct}%` : "No Data"}
                        tone={
                          pct === null
                            ? "slate"
                            : pct >= 75
                              ? "emerald"
                              : pct >= 60
                                ? "amber"
                                : "rose"
                        }
                      />
                    </div>
                    <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                      <div
                        className={`h-full rounded-full ${barTone}`}
                        style={{ width: `${pct ?? 0}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
