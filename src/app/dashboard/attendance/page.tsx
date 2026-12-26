"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  BarChart3,
  CalendarCheck2,
  Check,
  CheckCheck,
  CheckCircle2,
  ExternalLink,
  History,
  MessageSquare,
  Search,
  Send,
  UserCheck,
  UserX,
  X,
} from "lucide-react";
import { AttendancePercentageBoard } from "@/components/dashboard/AttendancePercentageBoard";
import { ConfirmDialog, Modal } from "@/components/ui/Modal";
import { EmptyState, StatCard } from "@/components/ui/StatCard";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { WhatsAppPhonePreview } from "@/components/ui/WhatsAppPhonePreview";
import { useApp } from "@/context/AppContext";
import {
  buildAbsentAlertMessage,
  computeProjectedCumulativeStats,
  computeStudentAttendanceStats,
  formatMonthLabel,
} from "@/lib/attendance";
import {
  formatBatchLabel,
  formatIndianDate,
  formatIndianDateTime,
  getInitials,
  getTodayISO,
} from "@/lib/format";
import { buildWhatsAppDeepLink } from "@/lib/whatsapp";
import { AttendanceStatus, WhatsAppLog } from "@/types";

export default function AttendancePage() {
  const {
    batches,
    students,
    attendance,
    settings,
    submitBatchAttendance,
    sendWhatsAppSimulation,
    showToast,
  } = useApp();

  const [activeTab, setActiveTab] = useState<"mark" | "monthly" | "history">("mark");
  const [selectedBatchId, setSelectedBatchId] = useState<string>(batches[0]?.id ?? "");
  const [selectedDate, setSelectedDate] = useState<string>(getTodayISO());
  const [statuses, setStatuses] = useState<Record<string, AttendanceStatus>>({});
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [submittedResults, setSubmittedResults] = useState<{
    presentCount: number;
    absentCount: number;
    sentLogs: WhatsAppLog[];
  } | null>(null);
  const [sentLogsByKey, setSentLogsByKey] = useState<Record<string, WhatsAppLog>>({});
  const [alertModalLogs, setAlertModalLogs] = useState<WhatsAppLog[]>([]);
  const [activeModalIndex, setActiveModalIndex] = useState(0);

  // History filters
  const currentMonthKey = getTodayISO().slice(0, 7);
  const [historyBatch, setHistoryBatch] = useState<string>("all");
  const [historyDate, setHistoryDate] = useState<string>("");
  const [historyStatus, setHistoryStatus] = useState<string>("all");
  const [historySearch, setHistorySearch] = useState<string>("");

  useEffect(() => {
    if (!selectedBatchId && batches.length > 0) {
      setSelectedBatchId(batches[0].id);
    }
  }, [batches, selectedBatchId]);

  const batchStudents = useMemo(
    () => students.filter((s) => s.batchId === selectedBatchId),
    [students, selectedBatchId]
  );

  const selectedBatch = batches.find((b) => b.id === selectedBatchId);

  useEffect(() => {
    setSubmittedResults(null);
  }, [selectedBatchId, selectedDate]);

  // Initialize statuses: load existing attendance for batch+date if saved, else default ALL to Present
  useEffect(() => {
    const existing = attendance.filter(
      (a) => a.batchId === selectedBatchId && a.date === selectedDate
    );
    const nextMap: Record<string, AttendanceStatus> = {};
    batchStudents.forEach((stu) => {
      const found = existing.find((e) => e.studentId === stu.id);
      nextMap[stu.id] = found ? found.status : "Present";
    });
    setStatuses(nextMap);
  }, [selectedBatchId, selectedDate, batchStudents, attendance]);

  const summary = useMemo(() => {
    const total = batchStudents.length;
    const absentList = batchStudents.filter((s) => statuses[s.id] === "Absent");
    const presentCount = total - absentList.length;
    return { total, presentCount, absentCount: absentList.length, absentList };
  }, [batchStudents, statuses]);

  const toggleStudent = async (studentId: string, nextStatus?: AttendanceStatus) => {
    const resolvedStatus: AttendanceStatus =
      nextStatus ?? (statuses[studentId] === "Present" ? "Absent" : "Present");
    const wasAbsent = statuses[studentId] === "Absent";

    setStatuses((prev) => ({
      ...prev,
      [studentId]: resolvedStatus,
    }));

    if (resolvedStatus === "Absent" && !wasAbsent) {
      const stu = batchStudents.find((s) => s.id === studentId);
      if (!stu) return;

      if (!settings.autoSendAbsentAlerts) {
        showToast({
          title: `${stu.name} marked Absent`,
          description: "Auto WhatsApp alerts are turned off in Settings.",
          variant: "info",
        });
        return;
      }

      const key = `${selectedDate}::${selectedBatchId}::${studentId}`;
      const existingLog = sentLogsByKey[key];
      if (existingLog) {
        setActiveModalIndex(0);
        setAlertModalLogs([existingLog]);
        return;
      }

      const projectedStats = computeProjectedCumulativeStats(
        stu.id,
        attendance,
        selectedDate,
        "Absent"
      );
      const msg = buildAbsentAlertMessage({
        parentName: stu.parentName,
        studentName: stu.name,
        batchName: selectedBatch?.name ?? "class",
        dateLabel: formatIndianDate(selectedDate),
        timing: selectedBatch?.timing ?? "Class time",
        instituteName: settings.instituteName,
        percentage: projectedStats.percentage,
        attended: projectedStats.attended,
        total: projectedStats.total,
      });

      const createdLog = await sendWhatsAppSimulation(stu.id, "Student Absent Alert", msg);
      if (createdLog) {
        setSentLogsByKey((prev) => ({ ...prev, [key]: createdLog }));
        setActiveModalIndex(0);
        setAlertModalLogs([createdLog]);
        showToast({
          title: "WhatsApp Message Sent!",
          description: `Absence alert delivered to ${stu.parentName} (+91 ${stu.parentPhone}).`,
          variant: "whatsapp",
        });
      }
    }
  };

  const markAllPresent = () => {
    const next: Record<string, AttendanceStatus> = {};
    batchStudents.forEach((s) => {
      next[s.id] = "Present";
    });
    setStatuses(next);
  };

  const handleConfirmSubmit = async () => {
    const alreadyNotifiedIds = batchStudents
      .filter((s) => Boolean(sentLogsByKey[`${selectedDate}::${selectedBatchId}::${s.id}`]))
      .map((s) => s.id);

    const result = await submitBatchAttendance(
      selectedBatchId,
      selectedDate,
      statuses,
      alreadyNotifiedIds
    );

    const priorAbsentLogs = batchStudents
      .filter((s) => statuses[s.id] === "Absent")
      .map((s) => sentLogsByKey[`${selectedDate}::${selectedBatchId}::${s.id}`])
      .filter((log): log is WhatsAppLog => Boolean(log));

    const combinedLogs = [...priorAbsentLogs, ...result.sentLogs];

    setSubmittedResults({
      presentCount: result.presentCount,
      absentCount: result.absentCount,
      sentLogs: combinedLogs,
    });

    if (combinedLogs.length > 0) {
      setActiveModalIndex(0);
      setAlertModalLogs(combinedLogs);
    }

    showToast({
      title:
        combinedLogs.length > 0 ? "Attendance Submitted & WhatsApp Sent!" : "Attendance submitted",
      description: `${result.presentCount} Present, ${result.absentCount} Absent. ${
        combinedLogs.length > 0
          ? `${combinedLogs.length} WhatsApp alert(s) delivered to parents.`
          : "No absence alerts needed."
      }`,
      variant: combinedLogs.length > 0 ? "whatsapp" : "success",
    });
  };

  const filteredHistory = useMemo(() => {
    return attendance
      .map((rec) => {
        const student = students.find((s) => s.id === rec.studentId);
        const batch = batches.find((b) => b.id === rec.batchId);
        return { ...rec, student, batch };
      })
      .filter((item) => {
        if (historyBatch !== "all" && item.batchId !== historyBatch) return false;
        if (historyDate && item.date !== historyDate) return false;
        if (historyStatus !== "all" && item.status !== historyStatus) return false;
        if (
          historySearch.trim() &&
          !item.student?.name.toLowerCase().includes(historySearch.toLowerCase())
        ) {
          return false;
        }
        return true;
      })
      .sort((a, b) => (a.date < b.date ? 1 : -1));
  }, [attendance, students, batches, historyBatch, historyDate, historyStatus, historySearch]);

  const activeAlertLog = alertModalLogs[activeModalIndex] ?? null;
  const activeAlertStudent = activeAlertLog
    ? students.find((s) => s.id === activeAlertLog.studentId)
    : null;

  return (
    <div className="space-y-6">
      {/* Header & Tabs */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-navy-900">Attendance Management</h1>
          <p className="mt-1 text-sm text-slate-500">
            All students start marked Present. Tap absent students and submit in seconds.
          </p>
        </div>

        <div className="inline-flex flex-wrap rounded-xl border border-slate-200 bg-white p-1 shadow-soft self-start">
          <button
            type="button"
            onClick={() => setActiveTab("mark")}
            className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-semibold transition-colors ${
              activeTab === "mark" ? "bg-teal-600 text-white" : "text-slate-600 hover:bg-slate-50"
            }`}
          >
            <CalendarCheck2 className="h-4 w-4" />
            Mark Attendance
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("monthly")}
            className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-semibold transition-colors ${
              activeTab === "monthly" ? "bg-teal-600 text-white" : "text-slate-600 hover:bg-slate-50"
            }`}
          >
            <BarChart3 className="h-4 w-4" />
            1st-Class % Summary
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("history")}
            className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-semibold transition-colors ${
              activeTab === "history" ? "bg-teal-600 text-white" : "text-slate-600 hover:bg-slate-50"
            }`}
          >
            <History className="h-4 w-4" />
            Attendance History
          </button>
        </div>
      </div>

      {activeTab === "mark" ? (
        <div className="space-y-5">
          {/* Batch + Date Controls */}
          <div className="grid gap-4 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-soft sm:grid-cols-2 lg:grid-cols-12 sm:p-5">
            <div className="lg:col-span-5">
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500">
                Select Batch
              </label>
              <select
                value={selectedBatchId}
                onChange={(e) => setSelectedBatchId(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm font-medium text-navy-900 outline-none focus:border-teal-500 focus:ring-2 focus:ring-teal-500/20"
              >
                {batches.map((b) => (
                  <option key={b.id} value={b.id}>
                    {formatBatchLabel(b, settings.academicYear)} ({b.timing})
                  </option>
                ))}
              </select>
            </div>

            <div className="lg:col-span-3">
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500">
                Attendance Date
              </label>
              <input
                type="date"
                value={selectedDate}
                onChange={(e) => setSelectedDate(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm font-medium text-navy-900 outline-none focus:border-teal-500 focus:ring-2 focus:ring-teal-500/20"
              />
            </div>

            <div className="flex items-end justify-between gap-2 sm:col-span-2 lg:col-span-4">
              <div className="flex flex-1 items-center gap-2 rounded-xl bg-slate-50 px-3.5 py-2.5 text-xs">
                <span className="font-semibold text-emerald-700">{summary.presentCount} Present</span>
                <span className="text-slate-300">•</span>
                <span className="font-semibold text-rose-600">{summary.absentCount} Absent</span>
              </div>
              <button
                type="button"
                onClick={markAllPresent}
                className="rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                Reset All Present
              </button>
            </div>
          </div>

          {/* Mobile-First Student Toggle List */}
          {batchStudents.length === 0 ? (
            <EmptyState
              icon={UserCheck}
              title="No students in this batch"
              description="Add students to this batch first to start marking daily attendance."
            />
          ) : (
            <div className="space-y-3">
              {batchStudents.map((stu) => {
                const isPresent = (statuses[stu.id] ?? "Present") === "Present";
                const sentLog = sentLogsByKey[`${selectedDate}::${selectedBatchId}::${stu.id}`];
                const monthStats = computeStudentAttendanceStats(stu.id, attendance, {
                  monthKey: selectedDate.slice(0, 7) || currentMonthKey,
                });
                const overallStats = computeStudentAttendanceStats(stu.id, attendance, {
                  monthKey: "all",
                });
                return (
                  <div
                    key={stu.id}
                    className={`flex flex-col gap-3 rounded-2xl border bg-white p-4 shadow-soft transition-all sm:flex-row sm:items-center sm:justify-between ${
                      isPresent ? "border-slate-200/80" : "border-rose-200 bg-rose-50/30"
                    }`}
                  >
                    <div className="flex items-center gap-3.5">
                      <div
                        className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-sm font-bold ${
                          isPresent
                            ? "bg-teal-100 text-teal-800"
                            : "bg-rose-100 text-rose-700"
                        }`}
                      >
                        {getInitials(stu.name)}
                      </div>
                      <div className="min-w-0">
                        <p className="text-base font-semibold text-navy-900">{stu.name}</p>
                        <p className="text-xs text-slate-500">
                          Parent: {stu.parentName} (+91 {stu.parentPhone})
                        </p>
                        <p className="mt-1 text-[11px] font-medium text-slate-500 tabular-nums">
                          {formatMonthLabel(selectedDate.slice(0, 7) || currentMonthKey)}:{" "}
                          <span className="font-semibold text-emerald-700">
                            {monthStats.attended} attended
                          </span>{" "}
                          •{" "}
                          <span className="font-semibold text-rose-600">
                            {monthStats.absent} absent
                          </span>{" "}
                          ({monthStats.total} classes
                          {monthStats.percentage !== null ? ` • ${monthStats.percentage}%` : ""})
                          {overallStats.percentage !== null
                            ? ` • From 1st class: ${overallStats.percentage}% (${overallStats.attended}/${overallStats.total})`
                            : ""}
                        </p>
                        {!isPresent && sentLog && (
                          <button
                            type="button"
                            onClick={() => {
                              setActiveModalIndex(0);
                              setAlertModalLogs([sentLog]);
                            }}
                            className="mt-1.5 inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700 hover:bg-emerald-100"
                          >
                            <CheckCheck className="h-3.5 w-3.5 text-emerald-600" />
                            WhatsApp Message Sent • View Alert
                          </button>
                        )}
                      </div>
                    </div>

                    {/* Large Touch-Friendly Toggle Buttons */}
                    <div className="grid grid-cols-2 gap-2.5 sm:w-64">
                      <button
                        type="button"
                        onClick={() => toggleStudent(stu.id, "Present")}
                        className={`flex items-center justify-center gap-1.5 rounded-xl py-3 text-sm font-semibold transition-all ${
                          isPresent
                            ? "bg-emerald-600 text-white shadow-sm"
                            : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                        }`}
                      >
                        <Check className="h-4 w-4" />
                        Present
                      </button>
                      <button
                        type="button"
                        onClick={() => toggleStudent(stu.id, "Absent")}
                        className={`flex items-center justify-center gap-1.5 rounded-xl py-3 text-sm font-semibold transition-all ${
                          !isPresent
                            ? "bg-rose-600 text-white shadow-sm"
                            : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                        }`}
                      >
                        <X className="h-4 w-4" />
                        Absent
                      </button>
                    </div>
                  </div>
                );
              })}

              {/* Sticky-style Summary & Submit Bar */}
              <div className="flex flex-col gap-4 rounded-2xl border border-teal-200 bg-white p-5 shadow-card sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <p className="text-sm font-bold text-navy-900">
                    {selectedBatch?.name} • {formatIndianDate(selectedDate)}
                  </p>
                  <p className="mt-0.5 text-xs text-slate-600">
                    {summary.presentCount} Present, {summary.absentCount} Absent out of {summary.total} students.
                    {settings.autoSendAbsentAlerts && summary.absentCount > 0
                      ? " WhatsApp absence alerts are sent when marked absent and summarized on submit."
                      : ""}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setConfirmOpen(true)}
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-teal-600 px-6 py-3.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-teal-700"
                >
                  <Send className="h-4 w-4" />
                  Submit Attendance
                </button>
              </div>
            </div>
          )}

          {/* Simulated WhatsApp Results After Submission */}
          {submittedResults && (
            <div className="rounded-2xl border border-emerald-200 bg-emerald-50/60 p-5 shadow-soft">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <div className="flex items-center gap-2 text-emerald-800">
                    <CheckCheck className="h-5 w-5" />
                    <h3 className="text-base font-bold">Attendance Recorded Successfully</h3>
                  </div>
                  <p className="mt-1 text-xs text-emerald-700">
                    {submittedResults.presentCount} Present • {submittedResults.absentCount} Absent
                  </p>
                </div>
              </div>

              {submittedResults.sentLogs.length > 0 ? (
                <div className="mt-4 space-y-2.5">
                  <p className="text-xs font-semibold uppercase tracking-wider text-emerald-800">
                    Simulated WhatsApp Absence Notifications Sent ({submittedResults.sentLogs.length})
                  </p>
                  <div className="grid gap-3 md:grid-cols-2">
                    {submittedResults.sentLogs.map((log, idx) => (
                      <div
                        key={log.id}
                        className="flex items-start justify-between gap-3 rounded-xl border border-emerald-200/80 bg-white p-3.5"
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <MessageSquare className="h-4 w-4 text-emerald-600" />
                            <p className="text-sm font-semibold text-navy-900">
                              {log.parentName} (+91 {log.parentPhone})
                            </p>
                          </div>
                          <p className="mt-1 line-clamp-2 text-xs text-slate-600">{log.content}</p>
                        </div>
                        <div className="flex shrink-0 items-center gap-1.5">
                          <a
                            href={buildWhatsAppDeepLink(log.parentPhone, log.content)}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700"
                          >
                            WhatsApp
                            <ExternalLink className="h-3 w-3" />
                          </a>
                          <button
                            type="button"
                            onClick={() => {
                              setActiveModalIndex(idx);
                              setAlertModalLogs(submittedResults.sentLogs);
                            }}
                            className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-700 hover:bg-emerald-100"
                          >
                            Preview
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ) : (
                <p className="mt-3 text-xs text-emerald-800">
                  100% attendance today! No absence alerts were required.
                </p>
              )}
            </div>
          )}
        </div>
      ) : activeTab === "monthly" ? (
        <AttendancePercentageBoard />
      ) : (
        /* Attendance History Tab */
        <div className="space-y-4">
          <div className="grid gap-3 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-soft sm:grid-cols-2 lg:grid-cols-4">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-slate-400" />
              <input
                value={historySearch}
                onChange={(e) => setHistorySearch(e.target.value)}
                placeholder="Search student..."
                className="w-full rounded-xl border border-slate-200 py-2 pl-9 pr-3 text-sm outline-none focus:border-teal-500"
              />
            </div>

            <select
              value={historyBatch}
              onChange={(e) => setHistoryBatch(e.target.value)}
              className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-teal-500"
            >
              <option value="all">All Batches</option>
              {batches.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name}
                </option>
              ))}
            </select>

            <input
              type="date"
              value={historyDate}
              onChange={(e) => setHistoryDate(e.target.value)}
              className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-teal-500"
            />

            <select
              value={historyStatus}
              onChange={(e) => setHistoryStatus(e.target.value)}
              className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-teal-500"
            >
              <option value="all">All Statuses</option>
              <option value="Present">Present</option>
              <option value="Absent">Absent</option>
            </select>
          </div>

          {filteredHistory.length === 0 ? (
            <EmptyState
              icon={UserX}
              title="No attendance records found"
              description="Try clearing your date or batch filters to view earlier attendance records."
              action={
                <button
                  type="button"
                  onClick={() => {
                    setHistoryBatch("all");
                    setHistoryDate("");
                    setHistoryStatus("all");
                    setHistorySearch("");
                  }}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-navy-900 hover:bg-slate-50"
                >
                  Clear Filters
                </button>
              }
            />
          ) : (
            <div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-soft">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-slate-100 bg-slate-50/70 text-xs font-semibold uppercase tracking-wider text-slate-500">
                    <tr>
                      <th className="px-5 py-3.5">Date</th>
                      <th className="px-5 py-3.5">Student</th>
                      <th className="px-5 py-3.5">Batch</th>
                      <th className="px-5 py-3.5">Status</th>
                      <th className="px-5 py-3.5">Marked At</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredHistory.slice(0, 40).map((item) => (
                      <tr key={item.id} className="hover:bg-slate-50/70">
                        <td className="px-5 py-3.5 font-medium text-navy-900 whitespace-nowrap">
                          {formatIndianDate(item.date)}
                        </td>
                        <td className="px-5 py-3.5 font-semibold text-navy-900">
                          {item.student?.name ?? "Unknown"}
                        </td>
                        <td className="px-5 py-3.5 text-slate-600">{item.batch?.name ?? "—"}</td>
                        <td className="px-5 py-3.5">
                          <StatusBadge
                            label={item.status}
                            tone={item.status === "Present" ? "emerald" : "rose"}
                          />
                        </td>
                        <td className="px-5 py-3.5 text-xs text-slate-500 whitespace-nowrap">
                          {formatIndianDateTime(item.markedAt)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Confirm Submission Modal */}
      <ConfirmDialog
        open={confirmOpen}
        onClose={() => setConfirmOpen(false)}
        onConfirm={handleConfirmSubmit}
        title="Confirm Attendance Submission"
        message={`Submit attendance for ${selectedBatch?.name ?? "batch"} on ${formatIndianDate(
          selectedDate
        )}?`}
        confirmLabel="Submit & Notify"
      >
        <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-xs space-y-1.5">
          <p className="font-semibold text-navy-900">
            Present: {summary.presentCount} • Absent: {summary.absentCount}
          </p>
          {summary.absentList.length > 0 ? (
            <p className="text-slate-600">
              Absent students (WhatsApp alerts sent/confirmed):{" "}
              <span className="font-semibold text-rose-700">
                {summary.absentList.map((s) => s.name).join(", ")}
              </span>
            </p>
          ) : (
            <p className="text-emerald-700">All students are marked Present.</p>
          )}
        </div>
      </ConfirmDialog>

      {/* Bigger WhatsApp Message Sent Alert Modal */}
      <Modal
        open={activeAlertLog !== null}
        onClose={() => setAlertModalLogs([])}
        title={
          alertModalLogs.length > 1
            ? `WhatsApp Alerts Sent (${alertModalLogs.length})`
            : "WhatsApp Message Sent!"
        }
        description="Official absence notification delivered to the parent's WhatsApp."
        size="lg"
      >
        {activeAlertLog && (
          <div className="space-y-5">
            {/* Prominent Green "Message Sent" Banner */}
            <div className="flex flex-col gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 p-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-center gap-3.5">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-emerald-600 text-white shadow-sm">
                  <CheckCircle2 className="h-7 w-7" />
                </div>
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h4 className="text-lg font-bold text-emerald-950">Message Sent!</h4>
                    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-600 px-2.5 py-0.5 text-xs font-semibold text-white">
                      <CheckCheck className="h-3.5 w-3.5" />
                      {activeAlertLog.status}
                    </span>
                  </div>
                  <p className="mt-0.5 text-sm text-emerald-800">
                    Sent to{" "}
                    <span className="font-semibold">
                      {activeAlertLog.parentName} (+91 {activeAlertLog.parentPhone})
                    </span>
                    {activeAlertStudent ? ` for ${activeAlertStudent.name}` : ""}
                  </p>
                </div>
              </div>
            </div>

            {/* Switcher if multiple absent students were submitted together */}
            {alertModalLogs.length > 1 && (
              <div className="flex flex-wrap gap-2">
                {alertModalLogs.map((log, idx) => {
                  const stu = students.find((s) => s.id === log.studentId);
                  const isActive = idx === activeModalIndex;
                  return (
                    <button
                      key={log.id}
                      type="button"
                      onClick={() => setActiveModalIndex(idx)}
                      className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition-colors ${
                        isActive
                          ? "bg-teal-600 text-white"
                          : "border border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100"
                      }`}
                    >
                      <CheckCheck className="h-3.5 w-3.5" />
                      {stu?.name ?? log.parentName}
                    </button>
                  );
                })}
              </div>
            )}

            {/* Details + Large WhatsApp Phone Preview */}
            <div className="grid items-center gap-6 md:grid-cols-12">
              <div className="space-y-4 md:col-span-6">
                <div className="rounded-2xl border border-slate-200 bg-slate-50/80 p-4 space-y-3 text-sm">
                  <div>
                    <p className="text-xs font-medium text-slate-500">Student Marked Absent</p>
                    <p className="font-bold text-navy-900">
                      {activeAlertStudent?.name ?? "Student"}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs font-medium text-slate-500">Parent WhatsApp</p>
                    <p className="font-semibold text-navy-900">
                      {activeAlertLog.parentName} • +91 {activeAlertLog.parentPhone}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs font-medium text-slate-500">Batch & Date</p>
                    <p className="font-medium text-slate-700">
                      {selectedBatch?.name ?? "Class"} • {formatIndianDate(selectedDate)}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs font-medium text-slate-500">Message Preview</p>
                    <p className="mt-1 whitespace-pre-line rounded-xl border border-slate-200 bg-white p-3 text-xs leading-relaxed text-slate-700">
                      {activeAlertLog.content}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2.5">
                  <a
                    href={buildWhatsAppDeepLink(activeAlertLog.parentPhone, activeAlertLog.content)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-emerald-700"
                  >
                    Open in WhatsApp
                    <ExternalLink className="h-4 w-4" />
                  </a>
                  <button
                    type="button"
                    onClick={() => setAlertModalLogs([])}
                    className="rounded-xl bg-teal-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-teal-700"
                  >
                    Done
                  </button>
                  <Link
                    href="/dashboard/whatsapp"
                    onClick={() => setAlertModalLogs([])}
                    className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-navy-900 hover:bg-slate-50"
                  >
                    Logs
                  </Link>
                </div>
              </div>

              <div className="md:col-span-6">
                <WhatsAppPhonePreview
                  instituteName={settings.instituteName}
                  recipientLabel={`${activeAlertLog.parentName} (+91 ${activeAlertLog.parentPhone})`}
                  message={activeAlertLog.content}
                  timeLabel={new Date(activeAlertLog.timestamp).toLocaleTimeString("en-IN", {
                    hour: "2-digit",
                    minute: "2-digit",
                    hour12: true,
                  })}
                />
              </div>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
