"use client";

import React from "react";
import { Building2, MapPin, Users } from "lucide-react";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { useApp } from "@/context/AppContext";
import { formatINR } from "@/lib/format";

export default function AdminInstitutesPage() {
  const { adminTeachers, plans } = useApp();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-navy-900">Coaching Institutes</h1>
        <p className="mt-1 text-sm text-slate-500">
          Directory of tuition academies and home tutors onboarded on ShikshaPay.
        </p>
      </div>

      {adminTeachers.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-200 bg-white px-6 py-12 text-center text-sm text-slate-500 shadow-soft">
          No coaching institutes registered yet. Newly registered teachers will appear here.
        </div>
      ) : (
        <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {adminTeachers.map((t) => {
            const planName = plans.find((p) => p.id === t.planId)?.name ?? t.planId;
            return (
              <div
                key={t.id}
                className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-soft"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-teal-50 text-teal-700">
                    <Building2 className="h-5 w-5" />
                  </div>
                  <StatusBadge
                    label={t.status}
                    tone={t.status === "Active" ? "emerald" : t.status === "Trial" ? "amber" : "rose"}
                  />
                </div>

                <h2 className="mt-3 text-base font-bold text-navy-900">{t.instituteName}</h2>
                <p className="text-xs text-slate-500">Owner: {t.name}</p>

                <div className="mt-4 space-y-2 border-t border-slate-100 pt-3 text-xs text-slate-600">
                  <div className="flex items-center justify-between">
                    <span className="inline-flex items-center gap-1.5">
                      <MapPin className="h-3.5 w-3.5 text-slate-400" />
                      {t.city || "—"}
                    </span>
                    <span className="font-semibold text-teal-700">{planName}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="inline-flex items-center gap-1.5">
                      <Users className="h-3.5 w-3.5 text-slate-400" />
                      {t.studentsCount} Students
                    </span>
                    <span className="font-bold text-navy-900 tabular-nums">
                      {formatINR(t.monthlyCollection)}/mo
                    </span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
