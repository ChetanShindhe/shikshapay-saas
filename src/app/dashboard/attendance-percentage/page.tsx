"use client";

import React from "react";
import Link from "next/link";
import { CalendarCheck2 } from "lucide-react";
import { AttendancePercentageBoard } from "@/components/dashboard/AttendancePercentageBoard";

export default function AttendancePercentagePage() {
  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-navy-900">
            Attendance Percentage (From 1st Class)
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Cumulative attendance percentage calculated from each student&apos;s very first recorded class.
          </p>
        </div>

        <Link
          href="/dashboard/attendance"
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-teal-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-teal-700"
        >
          <CalendarCheck2 className="h-4 w-4" />
          Mark Daily Attendance
        </Link>
      </div>

      <AttendancePercentageBoard />
    </div>
  );
}
