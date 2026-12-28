"use client";

import React from "react";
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
import { useApp } from "@/context/AppContext";
import { buildAdminRevenueSeries } from "@/lib/adminAnalytics";
import { formatINR } from "@/lib/format";

export default function AdminRevenueAnalyticsPage() {
  const { adminTransactions, adminTeachers } = useApp();
  const series = buildAdminRevenueSeries(adminTransactions, adminTeachers);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-navy-900">Revenue Analytics</h1>
        <p className="mt-1 text-sm text-slate-500">
          SaaS subscription MRR and Gross Tuition Fee Volume processed via UPI AutoPay.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-soft">
          <h2 className="text-base font-semibold text-navy-900">Monthly Recurring Revenue (MRR)</h2>
          <p className="text-xs text-slate-500">Subscription revenue across Basic & Pro plans</p>
          <div className="mt-4 h-72 w-full">
            {series.length === 0 ? (
              <div className="flex h-full items-center justify-center rounded-xl border border-dashed border-slate-200 bg-slate-50/70 px-4 text-center text-xs text-slate-500">
                No subscription revenue recorded yet.
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={series}>
                  <defs>
                    <linearGradient id="adminMrr" x1="0" y1="0" x2="0" y2="1">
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
                  <Area type="monotone" dataKey="mrr" name="SaaS MRR" stroke="#0D9488" strokeWidth={2.5} fill="url(#adminMrr)" />
                </AreaChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-soft">
          <h2 className="text-base font-semibold text-navy-900">
            Gross Tuition Volume (GTV) via UPI AutoPay
          </h2>
          <p className="text-xs text-slate-500">Total tuition fees collected by institutes</p>
          <div className="mt-4 h-72 w-full">
            {series.length === 0 ? (
              <div className="flex h-full items-center justify-center rounded-xl border border-dashed border-slate-200 bg-slate-50/70 px-4 text-center text-xs text-slate-500">
                No tuition fee volume recorded yet.
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={series}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                  <XAxis dataKey="month" tick={{ fontSize: 12, fill: "#64748B" }} axisLine={false} tickLine={false} />
                  <YAxis
                    tick={{ fontSize: 12, fill: "#64748B" }}
                    axisLine={false}
                    tickLine={false}
                    tickFormatter={(v) => (v >= 100000 ? `₹${(v / 100000).toFixed(1)}L` : `₹${Math.round(v / 1000)}k`)}
                  />
                  <Tooltip formatter={(val) => formatINR(Number(val ?? 0))} />
                  <Bar dataKey="gtv" name="Tuition GTV" fill="#0B1526" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
