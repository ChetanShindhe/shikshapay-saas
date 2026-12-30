"use client";

import React, { useMemo, useState } from "react";
import {
  CalendarCheck2,
  Eye,
  GraduationCap,
  RefreshCw,
  Search,
  Users,
} from "lucide-react";
import { StatCard, EmptyState } from "@/components/ui/StatCard";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { Modal } from "@/components/ui/Modal";
import { SEMESTER_OPTIONS, formatIndianDate } from "@/lib/format";
import { usePrincipalPortal } from "@/lib/usePrincipalPortal";
import type { PrincipalClassAttendanceRow } from "@/types";

export default function PrincipalAttendancePage() {
  const [monthFilter, setMonthFilter] = useState("all");
  const { data, loading, error, reload } = usePrincipalPortal(monthFilter);
  const [search, setSearch] = useState("");
  const [semesterFilter, setSemesterFilter] = useState("all");
  const [teacherFilter, setTeacherFilter] = useState("all");
  const [thresholdFilter, setThresholdFilter] = useState<"all" | "below75" | "above75">("all");
  const [selectedClass, setSelectedClass] = useState<PrincipalClassAttendanceRow | null>(null);
  const [sortLowestFirst, setSortLowestFirst] = useState(true);

  const classes = data?.classAttendance || [];

  const handleMonthChange = (val: string) => {
    const next = val || "all";
    setMonthFilter(next);
    void reload(next);
  };

  const teacherOptions = useMemo(() => {
    const set = new Set<string>();
    (data?.teachers || []).forEach((t) => {
      if (t.name) set.add(t.name);
    });
    classes.forEach((c) => {
      if (c.teacherName) set.add(c.teacherName);
    });
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [data?.teachers, classes]);

  const filteredClasses = useMemo(() => {
    const q = search.trim().toLowerCase();
    return classes.filter((cls) => {
      if (semesterFilter !== "all" && (cls.semester || "").trim() !== semesterFilter) {
        return false;
      }
      if (teacherFilter !== "all" && cls.teacherName !== teacherFilter) return false;
      if (thresholdFilter === "below75" && (cls.percentage === null || cls.percentage >= 75)) {
        return false;
      }
      if (thresholdFilter === "above75" && (cls.percentage === null || cls.percentage < 75)) {
        return false;
      }
      if (!q) return true;
      const matchesMeta =
        cls.batchName.toLowerCase().includes(q) ||
        (cls.semester || "").toLowerCase().includes(q) ||
        cls.subject.toLowerCase().includes(q) ||
        cls.teacherName.toLowerCase().includes(q) ||
        cls.grade.toLowerCase().includes(q);
      const matchesStudent = cls.students.some(
        (s) =>
          s.studentName.toLowerCase().includes(q) ||
          s.parentPhone.toLowerCase().includes(q)
      );
      return matchesMeta || matchesStudent;
    });
  }, [classes, semesterFilter, teacherFilter, thresholdFilter, search]);

  const stats = useMemo(() => {
    let totalStudents = 0;
    let totalSessions = 0;
    let presentSum = 0;
    let absentSum = 0;

    filteredClasses.forEach((c) => {
      totalStudents += c.totalStudents;
      totalSessions += c.sessionsCount;
      presentSum += c.presentCount;
      absentSum += c.absentCount;
    });

    const denominator = presentSum + absentSum;
    const avgPct = denominator > 0 ? Math.round((presentSum / denominator) * 100) : null;

    return {
      classCount: filteredClasses.length,
      totalStudents,
      totalSessions,
      avgPct,
    };
  }, [filteredClasses]);

  const sortedModalStudents = useMemo(() => {
    if (!selectedClass) return [];
    const list = [...selectedClass.students];
    list.sort((a, b) => {
      if (sortLowestFirst) {
        const aVal = a.percentage ?? 999;
        const bVal = b.percentage ?? 999;
        if (aVal !== bVal) return aVal - bVal;
      }
      return a.studentName.localeCompare(b.studentName);
    });
    return list;
  }, [selectedClass, sortLowestFirst]);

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
          onClick={() => void reload(monthFilter)}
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
            Class-Wise Attendance
          </h1>
          <p className="mt-0.5 text-sm text-slate-500">
            Monitor attendance percentage across all teachers and classes in{" "}
            <span className="font-medium text-slate-700">
              {data?.college.name || "your college"}
            </span>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <input
            type="month"
            value={monthFilter === "all" ? "" : monthFilter}
            onChange={(e) => handleMonthChange(e.target.value)}
            className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800 focus:border-emerald-600 focus:outline-none"
          />
          {monthFilter !== "all" ? (
            <button
              type="button"
              onClick={() => handleMonthChange("all")}
              className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              All Months
            </button>
          ) : null}
          <button
            type="button"
            onClick={() => void reload(monthFilter)}
            disabled={loading}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-60"
          >
            <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
            Refresh
          </button>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          title="Classes / Batches"
          value={stats.classCount}
          subtitle={monthFilter === "all" ? "All-time view" : `Filtered: ${monthFilter}`}
          icon={GraduationCap}
          tone="navy"
        />
        <StatCard
          title="Students Tracked"
          value={stats.totalStudents}
          subtitle="Across visible classes"
          icon={Users}
          tone="sky"
        />
        <StatCard
          title="Sessions Marked"
          value={stats.totalSessions}
          subtitle="Attendance dates recorded"
          icon={CalendarCheck2}
          tone="teal"
        />
        <StatCard
          title="Average Attendance"
          value={stats.avgPct !== null ? `${stats.avgPct}%` : "0%"}
          subtitle="Present / Total marked"
          icon={CalendarCheck2}
          tone="emerald"
        />
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
        <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-4">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search class, semester, subject, teacher, student..."
              className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-emerald-600 focus:bg-white focus:outline-none"
            />
          </div>

          <select
            value={semesterFilter}
            onChange={(e) => setSemesterFilter(e.target.value)}
            className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-800 focus:border-emerald-600 focus:bg-white focus:outline-none"
          >
            <option value="all">All Semesters (1st–6th)</option>
            {SEMESTER_OPTIONS.map((sem) => (
              <option key={sem} value={sem}>
                {sem}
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

          <select
            value={thresholdFilter}
            onChange={(e) =>
              setThresholdFilter(e.target.value as "all" | "below75" | "above75")
            }
            className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-800 focus:border-emerald-600 focus:bg-white focus:outline-none"
          >
            <option value="all">All Attendance Levels</option>
            <option value="above75">75% & Above (Good)</option>
            <option value="below75">Below 75% (Attention Needed)</option>
          </select>
        </div>
      </div>

      {filteredClasses.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
          <EmptyState
            icon={CalendarCheck2}
            title={
              classes.length === 0
                ? "No classes or attendance records found yet"
                : "No classes match your selected filters"
            }
            description={
              classes.length === 0
                ? "Once linked teachers create batches and mark daily attendance, class-wise summaries will appear here."
                : "Try resetting the month, teacher, or attendance threshold filter."
            }
          />
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {filteredClasses.map((cls) => {
            const pct = cls.percentage;
            const barColor =
              pct === null
                ? "bg-slate-200"
                : pct >= 75
                  ? "bg-emerald-500"
                  : pct >= 60
                    ? "bg-amber-500"
                    : "bg-rose-500";
            const badgeTone =
              pct === null
                ? "slate"
                : pct >= 75
                  ? "emerald"
                  : pct >= 60
                    ? "amber"
                    : "rose";

            return (
              <div
                key={cls.batchId}
                className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="truncate text-base font-bold text-slate-900">
                          {cls.batchName}
                        </h2>
                        {cls.semester ? (
                          <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-700">
                            {cls.semester}
                          </span>
                        ) : null}
                      </div>
                      <p className="mt-0.5 text-xs text-slate-500">
                        Teacher: <span className="font-semibold text-slate-700">{cls.teacherName}</span>
                        {cls.subject ? ` • ${cls.subject}` : ""}
                        {cls.academicYear ? ` • ${cls.academicYear}` : ""}
                      </p>
                      {cls.timing || cls.grade ? (
                        <p className="mt-0.5 text-xs text-slate-400">
                          {[cls.grade, cls.timing].filter(Boolean).join(" • ")}
                        </p>
                      ) : null}
                    </div>
                    <StatusBadge
                      label={pct !== null ? `${pct}%` : "No Data"}
                      tone={badgeTone}
                      dot
                    />
                  </div>

                  <div className="mt-4 h-2 w-full overflow-hidden rounded-full bg-slate-100">
                    <div
                      className={`h-full rounded-full transition-all ${barColor}`}
                      style={{ width: `${pct ?? 0}%` }}
                    />
                  </div>

                  <div className="mt-4 grid grid-cols-4 gap-2 rounded-xl border border-slate-100 bg-slate-50 p-3 text-center">
                    <div>
                      <p className="text-[11px] font-medium text-slate-500">Students</p>
                      <p className="text-sm font-bold text-slate-900">{cls.totalStudents}</p>
                    </div>
                    <div>
                      <p className="text-[11px] font-medium text-slate-500">Sessions</p>
                      <p className="text-sm font-bold text-slate-900">{cls.sessionsCount}</p>
                    </div>
                    <div>
                      <p className="text-[11px] font-medium text-emerald-700">Present</p>
                      <p className="text-sm font-bold text-emerald-700">{cls.presentCount}</p>
                    </div>
                    <div>
                      <p className="text-[11px] font-medium text-rose-600">Absent</p>
                      <p className="text-sm font-bold text-rose-600">{cls.absentCount}</p>
                    </div>
                  </div>

                  {cls.recentDates.length > 0 ? (
                    <div className="mt-3 flex flex-wrap items-center gap-1.5">
                      <span className="text-[11px] font-medium text-slate-400">Recent:</span>
                      {cls.recentDates.slice(0, 4).map((d) => (
                        <span
                          key={d.date}
                          className="rounded-md border border-slate-200 bg-slate-50 px-2 py-0.5 text-[11px] text-slate-600"
                        >
                          {formatIndianDate(d.date)} ({d.presentCount}P/{d.absentCount}A)
                        </span>
                      ))}
                    </div>
                  ) : null}
                </div>

                <div className="mt-4 flex items-center justify-end border-t border-slate-100 pt-3">
                  <button
                    type="button"
                    onClick={() => setSelectedClass(cls)}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    <Eye className="h-3.5 w-3.5" />
                    Student Breakdown ({cls.students.length})
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <Modal
        open={Boolean(selectedClass)}
        onClose={() => setSelectedClass(null)}
        title={selectedClass ? `${selectedClass.batchName} — Attendance` : "Class Attendance"}
        description={
          selectedClass
            ? `Teacher: ${selectedClass.teacherName}${selectedClass.semester ? ` • ${selectedClass.semester}` : ""} • ${selectedClass.sessionsCount} sessions marked • Overall ${selectedClass.percentage ?? 0}%`
            : undefined
        }
        size="xl"
      >
        {selectedClass ? (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-xs text-slate-500">
                Students below 75% attendance are highlighted in rose for quick follow-up.
              </p>
              <button
                type="button"
                onClick={() => setSortLowestFirst((v) => !v)}
                className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
              >
                Sort: {sortLowestFirst ? "Lowest % First" : "Name A–Z"}
              </button>
            </div>

            {sortedModalStudents.length === 0 ? (
              <EmptyState
                icon={Users}
                title="No students enrolled in this batch"
                description="Student attendance breakdown will show here once students are assigned to this batch."
              />
            ) : (
              <div className="overflow-x-auto rounded-xl border border-slate-200">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-500">
                    <tr>
                      <th className="px-4 py-2.5">Student</th>
                      <th className="px-4 py-2.5">Parent Contact</th>
                      <th className="px-4 py-2.5">Present</th>
                      <th className="px-4 py-2.5">Absent</th>
                      <th className="px-4 py-2.5">Total</th>
                      <th className="px-4 py-2.5">Attendance %</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {sortedModalStudents.map((stu) => {
                      const pct = stu.percentage;
                      const tone =
                        pct === null
                          ? "slate"
                          : pct >= 75
                            ? "emerald"
                            : pct >= 60
                              ? "amber"
                              : "rose";
                      return (
                        <tr key={stu.studentId} className="hover:bg-slate-50/60">
                          <td className="px-4 py-2.5 font-medium text-slate-900">
                            {stu.studentName}
                          </td>
                          <td className="px-4 py-2.5 text-xs text-slate-600">
                            {stu.parentPhone || "—"}
                            {stu.parentName ? ` (${stu.parentName})` : ""}
                          </td>
                          <td className="px-4 py-2.5 font-semibold text-emerald-700">
                            {stu.attended}
                          </td>
                          <td className="px-4 py-2.5 font-semibold text-rose-600">
                            {stu.absent}
                          </td>
                          <td className="px-4 py-2.5 text-slate-700">{stu.total}</td>
                          <td className="px-4 py-2.5">
                            <StatusBadge
                              label={pct !== null ? `${pct}%` : "No Data"}
                              tone={tone}
                            />
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        ) : null}
      </Modal>
    </div>
  );
}
