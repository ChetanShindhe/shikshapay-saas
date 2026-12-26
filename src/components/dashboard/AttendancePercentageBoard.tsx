"use client";

import React, { useMemo, useState } from "react";
import {
  BarChart3,
  Download,
  ExternalLink,
  Layers,
  Search,
  UserCheck,
  UserX,
} from "lucide-react";
import { EmptyState, StatCard } from "@/components/ui/StatCard";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { useApp } from "@/context/AppContext";
import {
  buildAbsentAlertMessage,
  computeProjectedCumulativeStats,
  computeStudentAttendanceStats,
  formatMonthLabel,
  getAttendanceBarColor,
  getAttendancePercentageTone,
  getAvailableAttendanceMonths,
} from "@/lib/attendance";
import { exportToCSV, formatIndianDate, getInitials, getTodayISO } from "@/lib/format";
import { buildWhatsAppDeepLink } from "@/lib/whatsapp";

export function AttendancePercentageBoard() {
  const { students, batches, attendance, settings, showToast } = useApp();

  const [periodFilter, setPeriodFilter] = useState<string>("all");
  const [batchFilter, setBatchFilter] = useState<string>("all");
  const [search, setSearch] = useState<string>("");

  const availableMonths = useMemo(() => getAvailableAttendanceMonths(attendance), [attendance]);

  const rows = useMemo(() => {
    return students
      .filter((s) => {
        if (batchFilter !== "all" && s.batchId !== batchFilter) return false;
        if (
          search.trim() &&
          !s.name.toLowerCase().includes(search.toLowerCase()) &&
          !s.parentName.toLowerCase().includes(search.toLowerCase())
        ) {
          return false;
        }
        return true;
      })
      .map((student) => {
        const batch = batches.find((b) => b.id === student.batchId);
        const stats = computeStudentAttendanceStats(student.id, attendance, {
          monthKey: periodFilter,
        });
        const cumulativeStats = computeStudentAttendanceStats(student.id, attendance, {
          monthKey: "all",
        });
        const projectedIfAbsentToday = computeProjectedCumulativeStats(
          student.id,
          attendance,
          getTodayISO(),
          "Absent"
        );
        return { student, batch, stats, cumulativeStats, projectedIfAbsentToday };
      });
  }, [students, batches, attendance, batchFilter, search, periodFilter]);

  const totals = useMemo(() => {
    const totalClasses = rows.reduce((acc, r) => acc + r.stats.total, 0);
    const totalAttended = rows.reduce((acc, r) => acc + r.stats.attended, 0);
    const totalAbsent = rows.reduce((acc, r) => acc + r.stats.absent, 0);
    const avgPercentage =
      totalClasses > 0 ? Math.round((totalAttended / totalClasses) * 100) : null;
    return { totalClasses, totalAttended, totalAbsent, avgPercentage };
  }, [rows]);

  const handleExportCSV = () => {
    const periodLabel = formatMonthLabel(periodFilter);
    exportToCSV(
      `attendance-percentage-${periodFilter}.csv`,
      [
        "Student Name",
        "Batch",
        "Period",
        "1st Class Date",
        "Total Classes",
        "Classes Attended",
        "Classes Absent",
        "Attendance %",
      ],
      rows.map((r) => [
        r.student.name,
        r.batch?.name ?? "—",
        periodLabel,
        r.cumulativeStats.firstClassDate ? formatIndianDate(r.cumulativeStats.firstClassDate) : "—",
        r.stats.total,
        r.stats.attended,
        r.stats.absent,
        r.stats.percentage !== null ? `${r.stats.percentage}%` : "—",
      ])
    );
    showToast({
      title: "Attendance % exported",
      description: `Downloaded CSV report (${periodLabel}).`,
      variant: "success",
    });
  };

  return (
    <div className="space-y-5">
      {/* Filters */}
      <div className="grid gap-3 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-soft sm:grid-cols-2 lg:grid-cols-12">
        <div className="relative lg:col-span-4">
          <Search className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-slate-400" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search student or parent..."
            className="w-full rounded-xl border border-slate-200 py-2 pl-9 pr-3 text-sm outline-none focus:border-teal-500"
          />
        </div>

        <div className="lg:col-span-3">
          <select
            value={periodFilter}
            onChange={(e) => setPeriodFilter(e.target.value)}
            aria-label="Select attendance period"
            className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-medium outline-none focus:border-teal-500"
          >
            <option value="all">From 1st Class (All Time)</option>
            {availableMonths.map((key) => (
              <option key={key} value={key}>
                {formatMonthLabel(key)}
              </option>
            ))}
          </select>
        </div>

        <div className="lg:col-span-3">
          <select
            value={batchFilter}
            onChange={(e) => setBatchFilter(e.target.value)}
            aria-label="Filter by batch"
            className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-teal-500"
          >
            <option value="all">All Batches</option>
            {batches.map((b) => (
              <option key={b.id} value={b.id}>
                {b.name}
              </option>
            ))}
          </select>
        </div>

        <div className="lg:col-span-2">
          <button
            type="button"
            onClick={handleExportCSV}
            className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-teal-600 px-3.5 py-2 text-sm font-semibold text-white shadow-sm hover:bg-teal-700"
          >
            <Download className="h-4 w-4" />
            Export CSV
          </button>
        </div>
      </div>

      {/* Summary KPI Cards */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard
          title="Overall Attendance %"
          value={totals.avgPercentage !== null ? `${totals.avgPercentage}%` : "—"}
          subtitle={formatMonthLabel(periodFilter)}
          icon={BarChart3}
          tone="teal"
        />
        <StatCard
          title="Total Classes"
          value={totals.totalClasses > 0 ? totals.totalClasses : "—"}
          subtitle={rows.length > 0 ? `Across ${rows.length} students` : "No students yet"}
          icon={Layers}
          tone="navy"
        />
        <StatCard
          title="Classes Attended"
          value={totals.totalClasses > 0 ? totals.totalAttended : "—"}
          subtitle="Present entries"
          icon={UserCheck}
          tone="emerald"
        />
        <StatCard
          title="Classes Absent"
          value={totals.totalClasses > 0 ? totals.totalAbsent : "—"}
          subtitle="Missed classes"
          icon={UserX}
          tone="rose"
        />
      </div>

      {rows.length === 0 ? (
        <EmptyState
          icon={UserX}
          title="No students found"
          description="Try clearing your batch or search filters to view attendance percentages from the 1st class."
        />
      ) : (
        <>
          {/* Mobile Cards */}
          <div className="space-y-3 lg:hidden">
            {rows.map(({ student, batch, stats, cumulativeStats, projectedIfAbsentToday }) => {
              const tone = getAttendancePercentageTone(stats.percentage);
              const absentMsg = buildAbsentAlertMessage({
                parentName: student.parentName,
                studentName: student.name,
                batchName: batch?.name ?? "class",
                dateLabel: formatIndianDate(getTodayISO()),
                timing: batch?.timing ?? "Class time",
                instituteName: settings.instituteName,
                percentage: projectedIfAbsentToday.percentage,
                attended: projectedIfAbsentToday.attended,
                total: projectedIfAbsentToday.total,
              });
              return (
                <div
                  key={student.id}
                  className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-soft"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <span className="flex h-10 w-10 items-center justify-center rounded-full bg-teal-100 text-xs font-bold text-teal-800">
                        {getInitials(student.name)}
                      </span>
                      <div>
                        <p className="font-semibold text-navy-900">{student.name}</p>
                        <p className="text-xs text-slate-500">
                          {batch?.name ?? "—"}
                          {cumulativeStats.firstClassDate
                            ? ` • 1st class: ${formatIndianDate(cumulativeStats.firstClassDate)}`
                            : ""}
                        </p>
                      </div>
                    </div>
                    <StatusBadge
                      label={stats.percentage !== null ? `${stats.percentage}%` : "No classes"}
                      tone={tone}
                    />
                  </div>

                  <div className="mt-3 grid grid-cols-3 gap-2 rounded-xl bg-slate-50 p-2.5 text-center text-xs tabular-nums">
                    <div>
                      <p className="text-slate-500">Total</p>
                      <p className="font-bold text-navy-900">{stats.total}</p>
                    </div>
                    <div>
                      <p className="text-slate-500">Attended</p>
                      <p className="font-bold text-emerald-700">{stats.attended}</p>
                    </div>
                    <div>
                      <p className="text-slate-500">Absent</p>
                      <p className="font-bold text-rose-600">{stats.absent}</p>
                    </div>
                  </div>

                  <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-slate-100">
                    <div
                      className={`h-full rounded-full ${getAttendanceBarColor(stats.percentage)}`}
                      style={{ width: `${stats.percentage ?? 0}%` }}
                    />
                  </div>

                  <div className="mt-3 flex justify-end">
                    <a
                      href={buildWhatsAppDeepLink(student.parentPhone, absentMsg)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1.5 text-xs font-semibold text-emerald-700 hover:bg-emerald-100"
                    >
                      Send Absent % Alert
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Desktop Table */}
          <div className="hidden overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-soft lg:block">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-slate-100 bg-slate-50/70 text-xs font-semibold uppercase tracking-wider text-slate-500">
                  <tr>
                    <th className="px-5 py-3.5">Student</th>
                    <th className="px-5 py-3.5">Batch</th>
                    <th className="px-5 py-3.5">1st Class Date</th>
                    <th className="px-5 py-3.5">Total Classes</th>
                    <th className="px-5 py-3.5">Attended</th>
                    <th className="px-5 py-3.5">Absent</th>
                    <th className="px-5 py-3.5">Attendance %</th>
                    <th className="px-5 py-3.5 text-right">WhatsApp Alert</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {rows.map(({ student, batch, stats, cumulativeStats, projectedIfAbsentToday }) => {
                    const tone = getAttendancePercentageTone(stats.percentage);
                    const absentMsg = buildAbsentAlertMessage({
                      parentName: student.parentName,
                      studentName: student.name,
                      batchName: batch?.name ?? "class",
                      dateLabel: formatIndianDate(getTodayISO()),
                      timing: batch?.timing ?? "Class time",
                      instituteName: settings.instituteName,
                      percentage: projectedIfAbsentToday.percentage,
                      attended: projectedIfAbsentToday.attended,
                      total: projectedIfAbsentToday.total,
                    });
                    return (
                      <tr key={student.id} className="hover:bg-slate-50/70">
                        <td className="px-5 py-3.5">
                          <div className="flex items-center gap-3">
                            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-teal-100 text-xs font-bold text-teal-800">
                              {getInitials(student.name)}
                            </span>
                            <div>
                              <p className="font-semibold text-navy-900">{student.name}</p>
                              <p className="text-xs text-slate-500">{student.parentName}</p>
                            </div>
                          </div>
                        </td>
                        <td className="px-5 py-3.5 text-slate-600">{batch?.name ?? "—"}</td>
                        <td className="px-5 py-3.5 text-xs text-slate-600 whitespace-nowrap">
                          {cumulativeStats.firstClassDate
                            ? formatIndianDate(cumulativeStats.firstClassDate)
                            : "—"}
                        </td>
                        <td className="px-5 py-3.5 font-semibold text-navy-900 tabular-nums">
                          {stats.total}
                        </td>
                        <td className="px-5 py-3.5 font-bold text-emerald-700 tabular-nums">
                          {stats.attended}
                        </td>
                        <td className="px-5 py-3.5 font-bold text-rose-600 tabular-nums">
                          {stats.absent}
                        </td>
                        <td className="px-5 py-3.5">
                          <div className="flex items-center gap-3">
                            <div className="h-2 w-24 overflow-hidden rounded-full bg-slate-100">
                              <div
                                className={`h-full rounded-full ${getAttendanceBarColor(stats.percentage)}`}
                                style={{ width: `${stats.percentage ?? 0}%` }}
                              />
                            </div>
                            <StatusBadge
                              label={stats.percentage !== null ? `${stats.percentage}%` : "No classes"}
                              tone={tone}
                            />
                          </div>
                        </td>
                        <td className="px-5 py-3.5 text-right whitespace-nowrap">
                          <a
                            href={buildWhatsAppDeepLink(student.parentPhone, absentMsg)}
                            target="_blank"
                            rel="noopener noreferrer"
                            title="Send absent notification with attendance percentage on WhatsApp"
                            className="inline-flex items-center gap-1 rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1.5 text-xs font-semibold text-emerald-700 hover:bg-emerald-100"
                          >
                            Absent Alert
                            <ExternalLink className="h-3 w-3" />
                          </a>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
