"use client";

import React, { useMemo, useState } from "react";
import { Search } from "lucide-react";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { useApp } from "@/context/AppContext";
import { formatIndianDate, formatINR } from "@/lib/format";

export default function AdminTeachersPage() {
  const { adminTeachers, plans, toggleAdminTeacherStatus, showToast } = useApp();
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");

  const filtered = useMemo(() => {
    return adminTeachers.filter((t) => {
      if (statusFilter !== "all" && t.status !== statusFilter) return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        return (
          t.name.toLowerCase().includes(q) ||
          (t.username || "").toLowerCase().includes(q) ||
          t.instituteName.toLowerCase().includes(q) ||
          t.city.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [adminTeachers, search, statusFilter]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-navy-900">Teachers Management</h1>
        <p className="mt-1 text-sm text-slate-500">
          Review registered tutors, subscription plans, and account statuses.
        </p>
      </div>

      <div className="grid gap-3 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-soft sm:grid-cols-12">
        <div className="relative sm:col-span-8">
          <Search className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-slate-400" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search teacher, institute, or city..."
            className="w-full rounded-xl border border-slate-200 py-2 pl-9 pr-3 text-sm outline-none focus:border-teal-500"
          />
        </div>
        <div className="sm:col-span-4">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-teal-500"
          >
            <option value="all">All Statuses</option>
            <option value="Active">Active</option>
            <option value="Trial">Trial</option>
            <option value="Suspended">Suspended</option>
          </select>
        </div>
      </div>

      <div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-soft">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-100 bg-slate-50/70 text-xs font-semibold uppercase tracking-wider text-slate-500">
              <tr>
                <th className="px-5 py-3.5">Teacher</th>
                <th className="px-5 py-3.5">Institute & City</th>
                <th className="px-5 py-3.5">Plan</th>
                <th className="px-5 py-3.5">Students</th>
                <th className="px-5 py-3.5">Fee Volume</th>
                <th className="px-5 py-3.5">Joined</th>
                <th className="px-5 py-3.5">Status</th>
                <th className="px-5 py-3.5 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-5 py-10 text-center text-xs text-slate-500">
                    {adminTeachers.length === 0
                      ? "No teachers registered yet."
                      : "No teachers match your search."}
                  </td>
                </tr>
              ) : (
                filtered.map((t) => {
                  const planName = plans.find((p) => p.id === t.planId)?.name ?? t.planId;
                  return (
                    <tr key={t.id} className="hover:bg-slate-50/70">
                      <td className="px-5 py-3.5">
                        <p className="font-semibold text-navy-900">{t.name}</p>
                        <p className="text-xs text-slate-500">
                          {t.username ? `@${t.username}` : t.phone ? `+91 ${t.phone}` : t.email || "—"}
                        </p>
                      </td>
                      <td className="px-5 py-3.5">
                        <p className="font-medium text-navy-900">{t.instituteName}</p>
                        <p className="text-xs text-slate-500">{t.city || "—"}</p>
                      </td>
                      <td className="px-5 py-3.5 font-medium text-teal-700">{planName}</td>
                      <td className="px-5 py-3.5 tabular-nums">{t.studentsCount}</td>
                      <td className="px-5 py-3.5 font-semibold text-navy-900 tabular-nums">
                        {formatINR(t.monthlyCollection)}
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
                      <td className="px-5 py-3.5 text-right">
                        <button
                          type="button"
                          onClick={() => {
                            toggleAdminTeacherStatus(t.id);
                            showToast({
                              title: t.status === "Suspended" ? "Account restored" : "Account suspended",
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
