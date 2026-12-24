"use client";

import React from "react";
import Link from "next/link";
import { Layers } from "lucide-react";
import { WeeklyTimetable } from "@/components/dashboard/WeeklyTimetable";
import { useApp } from "@/context/AppContext";

export default function TimetablePage() {
  const { batches, students } = useApp();

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-navy-900">Weekly Timetable</h1>
          <p className="mt-1 text-sm text-slate-500">
            Enter and edit your weekly class schedule manually by day and time slot, or switch to automatic batch mode.
          </p>
        </div>

        <Link
          href="/dashboard/batches"
          className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-navy-900 shadow-soft hover:bg-slate-50"
        >
          <Layers className="h-4 w-4 text-teal-600" />
          Manage Batches & Days
        </Link>
      </div>

      <WeeklyTimetable batches={batches} students={students} />
    </div>
  );
}
