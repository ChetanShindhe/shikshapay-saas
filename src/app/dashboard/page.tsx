"use client";

import React, { useMemo } from "react";
import Link from "next/link";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  ArrowUpRight,
  CalendarCheck2,
  CheckCircle2,
  IndianRupee,
  Layers,
  MessageSquare,
  Plus,
  Repeat,
  UserCheck,
  UserX,
  Users,
} from "lucide-react";
import { StatCard } from "@/components/ui/StatCard";
import { StatusBadge, getPaymentTone, getWhatsAppTone } from "@/components/ui/StatusBadge";
import { useApp } from "@/context/AppContext";
import { MONTHLY_REVENUE_SERIES, WEEKLY_ATTENDANCE_SERIES } from "@/data/mockData";
import {
  formatIndianDate,
  formatIndianDateTime,
  formatINR,
  formatOrdinalDay,
  getActiveBillingMonth,
  getTodayISO,
} from "@/lib/format";

export default function TeacherOverviewPage() {
  const { students, batches, attendance, payments, whatsappLogs, settings, sendFeeReminder, showToast } =
    useApp();

  const today = getTodayISO();
  const activeBillingMonth = useMemo(
    () => getActiveBillingMonth(settings, payments),
    [settings, payments]
  );

  const stats = useMemo(() => {
    const todayAttendance = attendance.filter((a) => a.date === today);
    const presentToday = todayAttendance.filter((a) => a.status === "Present").length;
    const absentToday = todayAttendance.filter((a) => a.status === "Absent").length;

    const currentMonthPayments = payments.filter((p) => p.billingMonth === activeBillingMonth);
    const collectedFees = currentMonthPayments
      .filter((p) => p.status === "Paid")
      .reduce((acc, p) => acc + p.amount, 0);
    const pendingFees = currentMonthPayments
      .filter((p) => p.status !== "Paid")
      .reduce((acc, p) => acc + p.amount, 0);

    return {
      totalStudents: students.length,
      totalBatches: batches.length,
      presentToday,
      absentToday,
      collectedFees,
      pendingFees,
    };
  }, [students, batches, attendance, payments, today, activeBillingMonth]);

  const recentPayments = useMemo(() => {
    return payments
      .filter((p) => p.status === "Paid")
      .slice(0, 5)
      .map((p) => ({
        ...p,
        student: students.find((s) => s.id === p.studentId),
      }));
  }, [payments, students]);

  const recentAbsentAlerts = useMemo(() => {
    return whatsappLogs.filter((w) => w.messageType === "Student Absent Alert").slice(0, 4);
  }, [whatsappLogs]);

  const upcomingCollections = useMemo(() => {
    return students
      .filter((s) => s.paymentStatus !== "Paid")
      .slice(0, 5)
      .map((s) => ({
        ...s,
        batchName: batches.find((b) => b.id === s.batchId)?.name ?? "Batch",
      }));
  }, [students, batches]);

  return (
    <div className="space-y-6">
      {/* Header + Quick Actions */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-navy-900">Dashboard Overview</h1>
          <p className="mt-1 text-sm text-slate-500">
            Today&apos;s attendance snapshot, WhatsApp alerts, and {activeBillingMonth} fee collections.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <Link
            href="/dashboard/attendance"
            className="inline-flex items-center gap-2 rounded-xl bg-teal-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-teal-700"
          >
            <CalendarCheck2 className="h-4 w-4" />
            Mark Attendance
          </Link>
          <Link
            href="/dashboard/students"
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm font-semibold text-navy-900 shadow-soft hover:bg-slate-50"
          >
            <Plus className="h-4 w-4 text-teal-600" />
            Add Student
          </Link>
          <Link
            href="/dashboard/autopay"
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm font-semibold text-navy-900 shadow-soft hover:bg-slate-50"
          >
            <Repeat className="h-4 w-4 text-teal-600" />
            AutoPay Link
          </Link>
        </div>
      </div>

      {/* 6 Summary Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
        <StatCard
          title="Total Students"
          value={stats.totalStudents}
          subtitle="Across all batches"
          icon={Users}
          tone="navy"
        />
        <StatCard
          title="Total Batches"
          value={stats.totalBatches}
          subtitle="Active schedules"
          icon={Layers}
          tone="teal"
        />
        <StatCard
          title="Today Present"
          value={stats.presentToday}
          subtitle="Marked present today"
          icon={UserCheck}
          tone="emerald"
        />
        <StatCard
          title="Today Absent"
          value={stats.absentToday}
          subtitle="Alerts auto-sent"
          icon={UserX}
          tone="rose"
        />
        <StatCard
          title="Monthly Collected"
          value={formatINR(stats.collectedFees)}
          subtitle={activeBillingMonth}
          icon={IndianRupee}
          tone="emerald"
          trend="+14%"
        />
        <StatCard
          title="Pending Fees"
          value={formatINR(stats.pendingFees)}
          subtitle="Pending / Overdue"
          icon={IndianRupee}
          tone="amber"
        />
      </div>

      {/* Charts Row */}
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-soft lg:col-span-7">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-semibold text-navy-900">Monthly Revenue (₹)</h2>
              <p className="text-xs text-slate-500">Collected vs pending tuition fees over 6 months</p>
            </div>
            <Link
              href="/dashboard/reports"
              className="inline-flex items-center gap-1 text-xs font-semibold text-teal-700 hover:underline"
            >
              Full Report <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          </div>
          <div className="mt-4 h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={MONTHLY_REVENUE_SERIES} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                <defs>
                  <linearGradient id="revGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#0D9488" stopOpacity={0.22} />
                    <stop offset="95%" stopColor="#0D9488" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                <XAxis dataKey="month" tick={{ fontSize: 12, fill: "#64748B" }} axisLine={false} tickLine={false} />
                <YAxis
                  tick={{ fontSize: 12, fill: "#64748B" }}
                  axisLine={false}
                  tickLine={false}
                  tickFormatter={(v) => `₹${Math.round(v / 1000)}k`}
                />
                <Tooltip
                  formatter={(val) => formatINR(Number(val ?? 0))}
                  contentStyle={{ borderRadius: "12px", borderColor: "#E2E8F0", fontSize: "12px" }}
                />
                <Area
                  type="monotone"
                  dataKey="collected"
                  name="Collected"
                  stroke="#0D9488"
                  strokeWidth={2.5}
                  fill="url(#revGrad)"
                />
                <Area
                  type="monotone"
                  dataKey="pending"
                  name="Pending"
                  stroke="#F59E0B"
                  strokeWidth={2}
                  fill="transparent"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-soft lg:col-span-5">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-semibold text-navy-900">Attendance Analytics (%)</h2>
              <p className="text-xs text-slate-500">Weekly batch attendance consistency</p>
            </div>
            <Link
              href="/dashboard/attendance"
              className="inline-flex items-center gap-1 text-xs font-semibold text-teal-700 hover:underline"
            >
              Attendance <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          </div>
          <div className="mt-4 h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={WEEKLY_ATTENDANCE_SERIES} margin={{ top: 10, right: 10, left: -15, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                <XAxis dataKey="day" tick={{ fontSize: 12, fill: "#64748B" }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 12, fill: "#64748B" }} axisLine={false} tickLine={false} />
                <Tooltip
                  formatter={(val) => `${val ?? 0}%`}
                  contentStyle={{ borderRadius: "12px", borderColor: "#E2E8F0", fontSize: "12px" }}
                />
                <Bar dataKey="present" name="Present %" fill="#059669" radius={[6, 6, 0, 0]} />
                <Bar dataKey="absent" name="Absent %" fill="#FB7185" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Bottom 3-Column Feed */}
      <div className="grid gap-6 lg:grid-cols-3">
        {/* Recent Payments */}
        <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-soft">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <h2 className="text-base font-semibold text-navy-900">Recent Payments</h2>
            <Link href="/dashboard/fees" className="text-xs font-semibold text-teal-700 hover:underline">
              View all
            </Link>
          </div>
          <div className="mt-3 space-y-3">
            {recentPayments.map((p) => (
              <div
                key={p.id}
                className="flex items-center justify-between gap-3 rounded-xl border border-slate-100 bg-slate-50/50 p-3"
              >
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-navy-900">
                    {p.student?.name ?? "Student"}
                  </p>
                  <p className="text-xs text-slate-500">
                    {p.method} • {formatIndianDate(p.paymentDate)}
                  </p>
                </div>
                <div className="text-right shrink-0">
                  <p className="text-sm font-bold text-navy-900 tabular-nums">{formatINR(p.amount)}</p>
                  <StatusBadge label={p.status} tone={getPaymentTone(p.status)} />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Recent Absent Notifications */}
        <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-soft">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <h2 className="text-base font-semibold text-navy-900">Recent Absent Alerts</h2>
            <Link href="/dashboard/whatsapp" className="text-xs font-semibold text-teal-700 hover:underline">
              WhatsApp Logs
            </Link>
          </div>
          <div className="mt-3 space-y-3">
            {recentAbsentAlerts.map((log) => (
              <div
                key={log.id}
                className="rounded-xl border border-slate-100 bg-slate-50/50 p-3"
              >
                <div className="flex items-center justify-between gap-2">
                  <p className="text-sm font-semibold text-navy-900">{log.parentName}</p>
                  <StatusBadge label={log.status} tone={getWhatsAppTone(log.status)} />
                </div>
                <p className="mt-1 line-clamp-2 text-xs text-slate-600">{log.content}</p>
                <p className="mt-1.5 text-[11px] text-slate-400">{formatIndianDateTime(log.timestamp)}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Upcoming Fee Collections */}
        <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-soft">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <h2 className="text-base font-semibold text-navy-900">Upcoming & Due Collections</h2>
            <Link href="/dashboard/fees" className="text-xs font-semibold text-teal-700 hover:underline">
              Manage Fees
            </Link>
          </div>
          <div className="mt-3 space-y-3">
            {upcomingCollections.length === 0 ? (
              <div className="flex flex-col items-center py-8 text-center text-xs text-slate-500">
                <CheckCircle2 className="h-7 w-7 text-emerald-500" />
                <p className="mt-2 font-medium">All students have paid for {activeBillingMonth}!</p>
              </div>
            ) : (
              upcomingCollections.map((stu) => (
                <div
                  key={stu.id}
                  className="flex items-center justify-between gap-2 rounded-xl border border-slate-100 bg-slate-50/50 p-3"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-navy-900">{stu.name}</p>
                    <p className="truncate text-xs text-slate-500">
                      Due {formatOrdinalDay(stu.billingDate)} • {stu.batchName}
                    </p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="text-sm font-bold text-navy-900 tabular-nums">
                      {formatINR(stu.monthlyFee)}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        sendFeeReminder(stu.id, stu.monthlyFee);
                        showToast({
                          title: "WhatsApp reminder sent",
                          description: `Fee reminder queued for ${stu.parentName} (+91 ${stu.parentPhone}).`,
                          variant: "success",
                        });
                      }}
                      title="Send WhatsApp Reminder"
                      className="rounded-lg border border-teal-200 bg-teal-50 p-1.5 text-teal-700 hover:bg-teal-100"
                    >
                      <MessageSquare className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
