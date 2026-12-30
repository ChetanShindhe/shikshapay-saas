"use client";

import React from "react";
import { Download, Upload } from "lucide-react";
import { exportToCSV } from "@/lib/format";

interface AttendanceExcelItem {
  date: string;
  studentName?: string;
  name?: string;
  rollNo?: string;
  status: string;
}

export default function AttendanceExcel({
  attendance,
}: {
  attendance?: AttendanceExcelItem[];
}) {
  const exportExcel = () => {
    const rows = (attendance || []).map((a) => [
      a.date || "",
      a.studentName || a.name || "",
      a.rollNo || "",
      a.status || "",
    ]);
    exportToCSV(
      "attendance.csv",
      ["Date", "Student Name", "Roll No", "Status"],
      rows
    );
  };

  const importExcel = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    const lines = text
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);
    const dataCount = Math.max(0, lines.length - 1);
    alert(`CSV/Excel import ho gaya, ${dataCount} rows mili`);
  };

  return (
    <div className="flex flex-wrap items-center gap-3 rounded-xl border border-slate-200 bg-white p-4">
      <button
        type="button"
        onClick={exportExcel}
        className="inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
      >
        <Download className="h-4 w-4" />
        Excel / CSV Download
      </button>
      <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100">
        <Upload className="h-4 w-4" />
        Import CSV File
        <input
          type="file"
          accept=".csv,.txt"
          onChange={(e) => void importExcel(e)}
          className="hidden"
        />
      </label>
    </div>
  );
}
