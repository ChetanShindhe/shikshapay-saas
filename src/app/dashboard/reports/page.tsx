"use client";

import React, { useMemo, useState } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { BarChart3, Download, FileSpreadsheet, Layers, UserCheck, UserX } from "lucide-react";
import { StatCard } from "@/components/ui/StatCard";
import { StatusBadge, getPaymentTone } from "@/components/ui/StatusBadge";
import { useApp } from "@/context/AppContext";
import {
  computeStudentAttendanceStats,
  formatMonthLabel,
  getAttendanceBarColor,
  getAttendancePercentageTone,
  getAvailableAttendanceMonths,
} from "@/lib/attendance";
import { exportToCSV, formatIndianDate, formatINR, getActiveBillingMonth, getTodayISO } from "@/lib/format";

type ReportTab =
  | "monthly-attendance"
  | "student-attendance"
  | "monthly-fees"
  | "pending-fees"
  | "batch-performance";

const TABS: { id: ReportTab; label: string }[] = [
  { id: "monthly-attendance", label: "Monthly Attendance" },
  { id: "student-attendance", label: "Student Attendance History" },
  { id: "monthly-fees", label: "Monthly Fee Collection" },
  { id: "pending-fees", label: "Pending Fee Report" },
  { id: "batch-performance", label: "Batch Performance" },
];

export default function ReportsPage() {
  const { students, batches, attendance, payments, settings, showToast } = useApp();
  const activeBillingMonth = useMemo(
    () => getActiveBillingMonth(settings, payments),
    [settings, payments]
  );
  const [activeTab, setActiveTab] = useState<ReportTab>("monthly-attendance");
  const [monthFilter, setMonthFilter] = useState(getTodayISO().slice(0, 7));
  const [batchFilter, setBatchFilter] = useState("all");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");

  const availableMonths = useMemo(() => getAvailableAttendanceMonths(attendance), [attendance]);

  const studentAttendanceSummary = useMemo(() => {
    const useCustomRange = Boolean(fromDate || toDate);
    return students
      .filter((s) => batchFilter === "all" || s.batchId === batchFilter)
      .map((s) => {
        const stats = computeStudentAttendanceStats(s.id, attendance, {
          monthKey: useCustomRange ? "all" : monthFilter,
          fromDate,
          toDate,
        });
        const batch = batches.find((b) => b.id === s.batchId)?.name ?? "—";
        return {
          student: s,
          batch,
          present: stats.attended,
          absent: stats.absent,
          total: stats.total,
          pct: stats.percentage,
        };
      });
  }, [students, batches, attendance, batchFilter, monthFilter, fromDate, toDate]);

  const monthlyAttendanceTotals = useMemo(() => {
    const total = studentAttendanceSummary.reduce((acc, r) => acc + r.total, 0);
    const present = studentAttendanceSummary.reduce((acc, r) => acc + r.present, 0);
    const absent = studentAttendanceSummary.reduce((acc, r) => acc + r.absent, 0);
    const avgPct = total > 0 ? Math.round((present / total) * 100) : null;
    return { total, present, absent, avgPct };
  }, [studentAttendanceSummary]);

  const revenueSeries = useMemo(() => {
    const byMonth = new Map<string, { month: string; collected: number; pending: number }>();
    for (const p of payments) {
      const label = p.billingMonth || activeBillingMonth;
      const cur = byMonth.get(label) ?? { month: label, collected: 0, pending: 0 };
      if (p.status === "Paid") cur.collected += p.amount;
      else cur.pending += p.amount;
      byMonth.set(label, cur);
    }
    return Array.from(byMonth.values());
  }, [payments, activeBillingMonth]);

  const batchSummary = useMemo(() => {
    return batches.map((b) => {
      const bStudents = students.filter((s) => s.batchId === b.id);
      const bAttendance = attendance.filter((a) => a.batchId === b.id);
      const present = bAttendance.filter((a) => a.status === "Present").length;
      const attPct = bAttendance.length > 0 ? Math.round((present / bAttendance.length) * 100) : null;
      const collected = payments
        .filter((p) => p.status === "Paid" && bStudents.some((s) => s.id === p.studentId))
        .reduce((acc, p) => acc + p.amount, 0);
      const pending = payments
        .filter(
          (p) =>
            p.status !== "Paid" &&
            p.billingMonth === activeBillingMonth &&
            bStudents.some((s) => s.id === p.studentId)
        )
        .reduce((acc, p) => acc + p.amount, 0);
      return {
        batch: b,
        studentCount: bStudents.length,
        attPct,
        collected,
        pending,
      };
    });
  }, [batches, students, attendance, payments, activeBillingMonth]);

  const pendingFeesRows = useMemo(() => {
    return payments
      .filter((p) => p.status !== "Paid")
      .map((p) => {
        const student = students.find((s) => s.id === p.studentId);
        const batch = batches.find((b) => b.id === student?.batchId);
        return { payment: p, student, batch };
      })
      .filter((row) => batchFilter === "all" || row.student?.batchId === batchFilter);
  }, [payments, students, batches, batchFilter]);

  const handleExportCSV = () => {
    if (activeTab === "monthly-attendance" || activeTab === "student-attendance") {
      const periodLabel =
        fromDate || toDate
          ? `${fromDate || "Start"} to ${toDate || "End"}`
          : formatMonthLabel(monthFilter);
      exportToCSV(
        "attendance-report.csv",
        [
          "Student Name",
          "Batch",
          "Period",
          "Total Classes",
          "Classes Attended",
          "Classes Absent",
          "Attendance %",
        ],
        studentAttendanceSummary.map((r) => [
          r.student.name,
          r.batch,
          periodLabel,
          r.total,
          r.present,
          r.absent,
          r.pct !== null ? `${r.pct}%` : "—",
        ])
      );
    } else if (activeTab === "monthly-fees") {
      exportToCSV(
        "monthly-fee-collection.csv",
        ["Month", "Collected (INR)", "Pending (INR)"],
        revenueSeries.map((m) => [m.month, m.collected, m.pending])
      );
    } else if (activeTab === "pending-fees") {
      exportToCSV(
        "pending-fees-report.csv",
        ["Student", "Parent", "Phone", "Billing Month", "Amount (INR)", "Status"],
        pendingFeesRows.map((r) => [
          r.student?.name ?? "",
          r.student?.parentName ?? "",
          r.student?.parentPhone ?? "",
          r.payment.billingMonth,
          r.payment.amount,
          r.payment.status,
        ])
      );
    } else {
      exportToCSV(
        "batch-performance-summary.csv",
        ["Batch Name", "Students", "Attendance %", "Collected (INR)", "Pending (INR)"],
        batchSummary.map((b) => [
          b.batch.name,
          b.studentCount,
          b.attPct !== null ? `${b.attPct}%` : "—",
          b.collected,
          b.pending,
        ])
      );
    }

    showToast({
      title: "CSV report exported",
      description: "Your report download has started.",
      variant: "success",
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-navy-900">Reports & Analytics</h1>
          <p className="mt-1 text-sm text-slate-500">
            Attendance summaries, fee collection reports, batch performance, and instant CSV exports.
          </p>
        </div>

        <button
          type="button"
          onClick={handleExportCSV}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-teal-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-teal-700"
        >
          <Download className="h-4 w-4" />
          Export CSV
        </button>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2 rounded-2xl border border-slate-200/80 bg-white p-2 shadow-soft">
        {TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setActiveTab(t.id)}
            className={`rounded-xl px-3.5 py-2 text-xs font-semibold transition-colors ${
              activeTab === t.id
                ? "bg-teal-600 text-white"
                : "text-slate-600 hover:bg-slate-100"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* Month, Date & Batch Filters */}
      <div className="grid gap-3 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-soft sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <label className="block text-xs font-semibold text-slate-500">Month</label>
          <select
            value={monthFilter}
            onChange={(e) => {
              setMonthFilter(e.target.value);
              setFromDate("");
              setToDate("");
            }}
            className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-teal-500"
          >
            {availableMonths.map((key) => (
              <option key={key} value={key}>
                {formatMonthLabel(key)}
              </option>
            ))}
            <option value="all">All Months</option>
          </select>
        </div>
        <div>
          <label className="block text-xs font-semibold text-slate-500">Filter by Batch</label>
          <select
            value={batchFilter}
            onChange={(e) => setBatchFilter(e.target.value)}
            className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-teal-500"
          >
            <option value="all">All Batches</option>
            {batches.map((b) => (
              <option key={b.id} value={b.id}>
                {b.name}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-xs font-semibold text-slate-500">From Date (optional)</label>
          <input
            type="date"
            value={fromDate}
            onChange={(e) => setFromDate(e.target.value)}
            className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-teal-500"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-slate-500">To Date (optional)</label>
          <input
            type="date"
            value={toDate}
            onChange={(e) => setToDate(e.target.value)}
            className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-teal-500"
          />
        </div>
      </div>

      {/* Tab Content */}
      {(activeTab === "monthly-attendance" || activeTab === "student-attendance") && (
        <div className="space-y-6">
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            <StatCard
              title="Avg Attendance %"
              value={monthlyAttendanceTotals.avgPct !== null ? `${monthlyAttendanceTotals.avgPct}%` : "—"}
              subtitle={fromDate || toDate ? "Custom date range" : formatMonthLabel(monthFilter)}
              icon={BarChart3}
              tone="teal"
            />
            <StatCard
              title="Total Classes"
              value={monthlyAttendanceTotals.total > 0 ? monthlyAttendanceTotals.total : "—"}
              subtitle="Logged student sessions"
              icon={Layers}
              tone="navy"
            />
            <StatCard
              title="Classes Attended"
              value={monthlyAttendanceTotals.total > 0 ? monthlyAttendanceTotals.present : "—"}
              subtitle="Total Present"
              icon={UserCheck}
              tone="emerald"
            />
            <StatCard
              title="Classes Absent"
              value={monthlyAttendanceTotals.total > 0 ? monthlyAttendanceTotals.absent : "—"}
              subtitle="Total Absent"
              icon={UserX}
              tone="rose"
            />
          </div>

          {activeTab === "monthly-attendance" && (
            <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-soft">
              <div className="flex items-center gap-2">
                <BarChart3 className="h-4 w-4 text-teal-600" />
                <h2 className="text-base font-semibold text-navy-900">
                  Student Attendance Rate (%) —{" "}
                  {fromDate || toDate ? "Selected Range" : formatMonthLabel(monthFilter)}
                </h2>
              </div>
              <div className="mt-4 h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={studentAttendanceSummary.slice(0, 12).map((r) => ({
                      name: r.student.name.split(" ")[0],
                      attendance: r.pct ?? 0,
                    }))}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                    <XAxis dataKey="name" tick={{ fontSize: 12, fill: "#64748B" }} axisLine={false} tickLine={false} />
                    <YAxis domain={[0, 100]} tick={{ fontSize: 12, fill: "#64748B" }} axisLine={false} tickLine={false} />
                    <Tooltip formatter={(val) => `${val ?? 0}%`} />
                    <Bar dataKey="attendance" name="Attendance %" fill="#0D9488" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          )}

          <div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-soft">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-slate-100 bg-slate-50/70 text-xs font-semibold uppercase tracking-wider text-slate-500">
                  <tr>
                    <th className="px-5 py-3.5">Student Name</th>
                    <th className="px-5 py-3.5">Batch</th>
                    <th className="px-5 py-3.5">Total Classes</th>
                    <th className="px-5 py-3.5">Classes Attended</th>
                    <th className="px-5 py-3.5">Classes Absent</th>
                    <th className="px-5 py-3.5">Attendance %</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {studentAttendanceSummary.map((r) => {
                    const tone = getAttendancePercentageTone(r.pct);
                    return (
                      <tr key={r.student.id} className="hover:bg-slate-50/70">
                        <td className="px-5 py-3.5 font-semibold text-navy-900">{r.student.name}</td>
                        <td className="px-5 py-3.5 text-slate-600">{r.batch}</td>
                        <td className="px-5 py-3.5 font-semibold text-navy-900 tabular-nums">{r.total}</td>
                        <td className="px-5 py-3.5 font-bold text-emerald-700 tabular-nums">
                          {r.present}
                        </td>
                        <td className="px-5 py-3.5 font-bold text-rose-600 tabular-nums">
                          {r.absent}
                        </td>
                        <td className="px-5 py-3.5">
                          <div className="flex items-center gap-3">
                            <div className="h-2 w-24 overflow-hidden rounded-full bg-slate-100">
                              <div
                                className={`h-full rounded-full ${getAttendanceBarColor(r.pct)}`}
                                style={{ width: `${r.pct ?? 0}%` }}
                              />
                            </div>
                            <StatusBadge
                              label={r.pct !== null ? `${r.pct}%` : "No classes"}
                              tone={tone}
                            />
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {activeTab === "monthly-fees" && (
        <div className="space-y-6">
          <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-soft">
            <h2 className="text-base font-semibold text-navy-900">
              Monthly Fee Collection vs Pending (₹)
            </h2>
            <div className="mt-4 h-72 w-full">
              {revenueSeries.length === 0 ? (
                <div className="flex h-full items-center justify-center rounded-xl border border-dashed border-slate-200 bg-slate-50/50 text-xs font-medium text-slate-500">
                  No fee payment records yet.
                </div>
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={revenueSeries}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                    <XAxis dataKey="month" tick={{ fontSize: 12, fill: "#64748B" }} axisLine={false} tickLine={false} />
                    <YAxis
                      tick={{ fontSize: 12, fill: "#64748B" }}
                      axisLine={false}
                      tickLine={false}
                      tickFormatter={(v) => `₹${Math.round(v / 1000)}k`}
                    />
                    <Tooltip formatter={(val) => formatINR(Number(val ?? 0))} />
                    <Bar dataKey="collected" name="Collected" fill="#0D9488" radius={[6, 6, 0, 0]} />
                    <Bar dataKey="pending" name="Pending" fill="#F59E0B" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              )}
            </div>
          </div>
        </div>
      )}

      {activeTab === "pending-fees" && (
        <div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-soft">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-100 bg-slate-50/70 text-xs font-semibold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-5 py-3.5">Student</th>
                  <th className="px-5 py-3.5">Parent Contact</th>
                  <th className="px-5 py-3.5">Batch</th>
                  <th className="px-5 py-3.5">Billing Month</th>
                  <th className="px-5 py-3.5">Amount Due</th>
                  <th className="px-5 py-3.5">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {pendingFeesRows.map((row) => (
                  <tr key={row.payment.id} className="hover:bg-slate-50/70">
                    <td className="px-5 py-3.5 font-semibold text-navy-900">
                      {row.student?.name ?? "—"}
                    </td>
                    <td className="px-5 py-3.5 text-slate-600">
                      {row.student?.parentName} (+91 {row.student?.parentPhone})
                    </td>
                    <td className="px-5 py-3.5 text-slate-600">{row.batch?.name ?? "—"}</td>
                    <td className="px-5 py-3.5 text-slate-600">{row.payment.billingMonth}</td>
                    <td className="px-5 py-3.5 font-bold text-navy-900 tabular-nums">
                      {formatINR(row.payment.amount)}
                    </td>
                    <td className="px-5 py-3.5">
                      <StatusBadge
                        label={row.payment.status}
                        tone={getPaymentTone(row.payment.status)}
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {activeTab === "batch-performance" && (
        <div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-soft">
          <div className="flex items-center gap-2 border-b border-slate-100 px-5 py-4">
            <FileSpreadsheet className="h-4 w-4 text-teal-600" />
            <h2 className="text-base font-semibold text-navy-900">Batch Performance Summary</h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-100 bg-slate-50/70 text-xs font-semibold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-5 py-3.5">Batch Name</th>
                  <th className="px-5 py-3.5">Timing</th>
                  <th className="px-5 py-3.5">Students</th>
                  <th className="px-5 py-3.5">Avg Attendance</th>
                  <th className="px-5 py-3.5">Total Collected</th>
                  <th className="px-5 py-3.5">Pending ({activeBillingMonth})</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {batchSummary.map((b) => (
                  <tr key={b.batch.id} className="hover:bg-slate-50/70">
                    <td className="px-5 py-3.5 font-semibold text-navy-900">{b.batch.name}</td>
                    <td className="px-5 py-3.5 text-slate-600">{b.batch.timing}</td>
                    <td className="px-5 py-3.5 tabular-nums">{b.studentCount}</td>
                    <td className="px-5 py-3.5">
                      <StatusBadge
                        label={b.attPct !== null ? `${b.attPct}%` : "—"}
                        tone={b.attPct !== null ? "emerald" : "slate"}
                      />
                    </td>
                    <td className="px-5 py-3.5 font-bold text-emerald-700 tabular-nums">
                      {formatINR(b.collected)}
                    </td>
                    <td className="px-5 py-3.5 font-semibold text-amber-700 tabular-nums">
                      {formatINR(b.pending)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <p className="text-xs text-slate-400">
        Report snapshot generated on {formatIndianDate(new Date().toISOString())}.
      </p>
    </div>
  );
}
