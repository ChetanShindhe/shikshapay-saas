"use client";

import React from "react";
import Link from "next/link";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  ArrowUpRight,
  CreditCard,
  IndianRupee,
  Receipt,
  UserCheck,
  Users,
} from "lucide-react";
import { StatCard } from "@/components/ui/StatCard";
import { StatusBadge, getPaymentTone } from "@/components/ui/StatusBadge";
import { useApp } from "@/context/AppContext";
import { buildAdminRevenueSeries, calculateAdminMrr } from "@/lib/adminAnalytics";
import { formatIndianDate, formatINR } from "@/lib/format";

export default function AdminOverviewPage() {
  const { adminTeachers, adminTransactions, plans, toggleAdminTeacherStatus, showToast } = useApp();

  const activeTeachers = adminTeachers.filter((t) => t.status === "Active").length;
  const totalStudents = adminTeachers.reduce((acc, t) => acc + t.studentsCount, 0);
  const activeSubscriptions = adminTeachers.filter((t) => t.status !== "Suspended").length;
  const mrr = calculateAdminMrr(adminTeachers, plans);
  const totalTransactions = adminTransactions.length;
  const revenueSeries = buildAdminRevenueSeries(adminTransactions, adminTeachers);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-navy-900">Super Admin Overview</h1>
        <p className="mt-1 text-sm text-slate-500">
          Platform-wide metrics across registered tutors, coaching institutes, subscriptions, and fee volume.
        </p>
      </div>

      {/* 6 Platform Stats */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
        <StatCard
          title="Registered Teachers"
          value={adminTeachers.length}
          subtitle="All onboarding"
          icon={Users}
          tone="navy"
        />
        <StatCard
          title="Active Teachers"
          value={activeTeachers}
          subtitle="Active accounts"
          icon={UserCheck}
          tone="emerald"
        />
        <StatCard
          title="Total Students"
          value={totalStudents.toLocaleString("en-IN")}
          subtitle="Managed on platform"
          icon={Users}
          tone="teal"
        />
        <StatCard
          title="Active Subscriptions"
          value={activeSubscriptions}
          subtitle="Paid + Trialing"
          icon={CreditCard}
          tone="sky"
        />
        <StatCard
          title="Monthly Recurring Rev"
          value={formatINR(mrr)}
          subtitle="SaaS MRR"
          icon={IndianRupee}
          tone="emerald"
        />
        <StatCard
          title="Total Transactions"
          value={totalTransactions.toLocaleString("en-IN")}
          subtitle="AutoPay + SaaS"
          icon={Receipt}
          tone="amber"
        />
      </div>

      {/* MRR Chart + Recent Transactions */}
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-soft lg:col-span-7">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-semibold text-navy-900">SaaS MRR Growth (₹)</h2>
              <p className="text-xs text-slate-500">Monthly recurring subscription revenue</p>
            </div>
            <Link
              href="/admin/revenue"
              className="inline-flex items-center gap-1 text-xs font-semibold text-teal-700 hover:underline"
            >
              Analytics <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          </div>
          <div className="mt-4 h-64 w-full">
            {revenueSeries.length === 0 ? (
              <div className="flex h-full items-center justify-center rounded-xl border border-dashed border-slate-200 bg-slate-50/70 px-4 text-center text-xs text-slate-500">
                No MRR data yet. Revenue growth appears here once teachers register and subscribe.
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={revenueSeries}>
                  <defs>
                    <linearGradient id="mrrGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#0D9488" stopOpacity={0.25} />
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
                  <Tooltip formatter={(val) => formatINR(Number(val ?? 0))} />
                  <Area
                    type="monotone"
                    dataKey="mrr"
                    name="MRR"
                    stroke="#0D9488"
                    strokeWidth={2.5}
                    fill="url(#mrrGrad)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-soft lg:col-span-5">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <h2 className="text-base font-semibold text-navy-900">Recent Platform Transactions</h2>
            <Link href="/admin/transactions" className="text-xs font-semibold text-teal-700 hover:underline">
              View all
            </Link>
          </div>
          <div className="mt-3 space-y-3">
            {adminTransactions.length === 0 ? (
              <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50/60 px-4 py-10 text-center text-xs text-slate-500">
                No platform transactions yet.
              </div>
            ) : (
              adminTransactions.slice(0, 5).map((tx) => (
                <div
                  key={tx.id}
                  className="flex items-center justify-between gap-3 rounded-xl border border-slate-100 bg-slate-50/50 p-3"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-navy-900">{tx.instituteName}</p>
                    <p className="text-xs text-slate-500">
                      {tx.type} • {formatIndianDate(tx.date)}
                    </p>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="text-sm font-bold text-navy-900 tabular-nums">{formatINR(tx.amount)}</p>
                    <StatusBadge label={tx.status} tone={getPaymentTone(tx.status)} />
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Teacher Management Quick Table */}
      <div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-soft">
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
          <h2 className="text-base font-semibold text-navy-900">Registered Teachers & Institutes</h2>
          <Link href="/admin/teachers" className="text-xs font-semibold text-teal-700 hover:underline">
            Manage all teachers →
          </Link>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-100 bg-slate-50/70 text-xs font-semibold uppercase tracking-wider text-slate-500">
              <tr>
                <th className="px-5 py-3.5">Teacher & Institute</th>
                <th className="px-5 py-3.5">City</th>
                <th className="px-5 py-3.5">Plan</th>
                <th className="px-5 py-3.5">Students</th>
                <th className="px-5 py-3.5">Monthly Fee Vol</th>
                <th className="px-5 py-3.5">Status</th>
                <th className="px-5 py-3.5 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {adminTeachers.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-5 py-10 text-center text-xs text-slate-500">
                    No teachers have registered yet.
                  </td>
                </tr>
              ) : (
                adminTeachers.map((t) => {
                  const planName = plans.find((p) => p.id === t.planId)?.name ?? t.planId;
                  return (
                    <tr key={t.id} className="hover:bg-slate-50/70">
                      <td className="px-5 py-3.5">
                        <p className="font-semibold text-navy-900">{t.name}</p>
                        <p className="text-xs text-slate-500">{t.instituteName}</p>
                      </td>
                      <td className="px-5 py-3.5 text-slate-600">{t.city || "—"}</td>
                      <td className="px-5 py-3.5 font-medium text-teal-700">{planName}</td>
                      <td className="px-5 py-3.5 tabular-nums">{t.studentsCount}</td>
                      <td className="px-5 py-3.5 font-semibold text-navy-900 tabular-nums">
                        {formatINR(t.monthlyCollection)}
                      </td>
                      <td className="px-5 py-3.5">
                        <StatusBadge
                          label={t.status}
                          tone={
                            t.status === "Active" ? "emerald" : t.status === "Trial" ? "amber" : "rose"
                          }
                        />
                      </td>
                      <td className="px-5 py-3.5 text-right">
                        <button
                          type="button"
                          onClick={() => {
                            toggleAdminTeacherStatus(t.id);
                            showToast({
                              title: t.status === "Suspended" ? "Teacher activated" : "Teacher suspended",
                              description: `${t.name} status updated.`,
                              variant: "info",
                            });
                          }}
                          className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                        >
                          {t.status === "Suspended" ? "Activate" : "Suspend"}
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
