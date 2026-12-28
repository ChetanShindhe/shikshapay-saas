"use client";

import React from "react";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { useApp } from "@/context/AppContext";
import { formatIndianDate, formatINR } from "@/lib/format";

export default function AdminSubscriptionsPage() {
  const { adminTeachers, plans } = useApp();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-navy-900">
          Subscription Management
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          Track active SaaS plans, trial conversions, and monthly billing amounts per teacher.
        </p>
      </div>

      <div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-soft">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-100 bg-slate-50/70 text-xs font-semibold uppercase tracking-wider text-slate-500">
              <tr>
                <th className="px-5 py-3.5">Institute & Teacher</th>
                <th className="px-5 py-3.5">Plan</th>
                <th className="px-5 py-3.5">Monthly Price</th>
                <th className="px-5 py-3.5">Student Limit</th>
                <th className="px-5 py-3.5">Start Date</th>
                <th className="px-5 py-3.5">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {adminTeachers.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-5 py-10 text-center text-xs text-slate-500">
                    No subscriptions yet. Subscriptions appear once teachers register.
                  </td>
                </tr>
              ) : (
                adminTeachers.map((t) => {
                  const plan = plans.find((p) => p.id === t.planId);
                  return (
                    <tr key={t.id} className="hover:bg-slate-50/70">
                      <td className="px-5 py-3.5">
                        <p className="font-semibold text-navy-900">{t.instituteName}</p>
                        <p className="text-xs text-slate-500">{t.name}</p>
                      </td>
                      <td className="px-5 py-3.5 font-semibold text-teal-700">
                        {plan?.name ?? t.planId}
                      </td>
                      <td className="px-5 py-3.5 font-bold text-navy-900 tabular-nums">
                        {formatINR(plan?.price ?? 0)}
                      </td>
                      <td className="px-5 py-3.5 text-slate-600 tabular-nums">
                        {t.studentsCount} / {plan?.studentLimit ?? 0}
                      </td>
                      <td className="px-5 py-3.5 text-xs text-slate-500">
                        {formatIndianDate(t.joinedDate)}
                      </td>
                      <td className="px-5 py-3.5">
                        <StatusBadge
                          label={t.status}
                          tone={
                            t.status === "Active" ? "emerald" : t.status === "Trial" ? "amber" : "rose"
                          }
                        />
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
