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
import AttendanceExcel from "@/components/dashboard/AttendanceExcel";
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
      variant: combinedLogs.length > 0 ?

        
 "whatsapp" : "success",
    });
    setConfirmOpen(false);
  };

  const historyRows = useMemo(() => {
    return attendance
      .filter((a) => historyBatch === "all" || a.batchId === historyBatch)
      .filter((a) => !historyDate || a.date === historyDate)
      .filter((a) => historyStatus === "all" || a.status === historyStatus)
      .map((a) => ({
        ...a,
        student: students.find((s) => s.id === a.studentId),
        batch: batches.find((b) => b.id === a.batchId),
      }))
      .filter((r) =>
        r.student?.name.toLowerCase().includes(historySearch.toLowerCase())
      )
      .sort((a, b) => b.date.localeCompare(a.date));
  }, [attendance, students, batches, historyBatch, historyDate, historyStatus, historySearch]);

  return (
    <div className="space-y-6 p-4 md:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">Attendance</h1>
          <p className="text-sm text-slate-500">
            {formatMonthLabel(currentMonthKey)}
          </p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={() => setActiveTab("mark")}
            className={`rounded-lg px-4 py-2 text-sm font-medium ${activeTab === "mark" ? "bg-blue-600 text-white" : "bg-slate-100"}`}
          >
            <CalendarCheck2 className="mr-1 inline h-4 w-4" /> Mark
          </button>
          <button
            onClick={() => setActiveTab("monthly")}
            className={`rounded-lg px-4 py-2 text-sm font-medium ${activeTab === "monthly" ? "bg-blue-600 text-white" : "bg-slate-100"}`}
          >
            <BarChart3 className="mr-1 inline h-4 w-4" /> Monthly
          </button>
          <button
            onClick={() => setActiveTab("history")}
            className={`rounded-lg px-4 py-2 text-sm font-medium ${activeTab === "history" ? "bg-blue-600 text-white" : "bg-slate-100"}`}
          >
            <History className="mr-1 inline h-4 w-4" /> History
          </button>
        </div>
      </div>

      {activeTab === "mark" && (
        <div className="space-y-4">
          <div className="flex flex-wrap gap-3">
            <select
              value={selectedBatchId}
              onChange={(e) => setSelectedBatchId(e.target.value)}
              className="rounded-lg border px-3 py-2"
            >
              {batches.map((b) => (
                <option key={b.id} value={b.id}>
                  {formatBatchLabel(b)}
                </option>
              ))}
            </select>
            <input
              type="date"
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
              className="rounded-lg border px-3 py-2"
            />
            <button onClick={markAllPresent} className="rounded-lg bg-green-600 px-4 py-2 text-white">
              <CheckCheck className="mr-1 inline h-4 w-4" /> All Present
            </button>
          </div>
          <div className="grid grid-cols-3 gap-3">
            <div className="rounded-xl bg-slate-100 p-4 text-center">
              <p className="text-2xl font-bold">{summary.total}</p>
              <p className="text-xs">Total</p>
            </div>
            <div className="rounded-xl bg-green-100 p-4 text-center">
              <p className="text-2xl font-bold">{summary.presentCount}</p>
              <p className="text-xs">Present</p>
            </div>
            <div className="rounded-xl bg-red-100 p-4 text-center">
              <p className="text-2xl font-bold">{summary.absentCount}</p>
              <p className="text-xs">Absent</p>
            </div>
          </div>

                    <div className="space-y-2">
            {batchStudents.length === 0 && (
              <p className="rounded-lg bg-slate-50 p-4 text-center text-sm text-slate-500">
                Is batch me koi student nahi hai.
              </p>
            )}
            {batchStudents.map((stu) => {
              const isPresent = statuses[stu.id] !== "Absent";
              const stats = computeStudentAttendanceStats(stu.id, attendance);
              return (
                <div
                  key={stu.id}
                  className="flex items-center justify-between gap-3 rounded-xl border p-3"
                >
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-full bg-blue-100 font-bold text-blue-700">
                      {getInitials(stu.name)}
                    </div>
                    <div>
                      <p className="font-medium">{stu.name}</p>
                      <p className="text-xs text-slate-500">
                        {stats.percentage}% attendance
                      </p>
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <button
                      onClick={() => toggleStudent(stu.id, "Present")}
                      className={`rounded-lg px-3 py-2 text-sm font-medium ${isPresent ? "bg-green-600 text-white" : "bg-slate-100"}`}
                    >
                      <UserCheck className="mr-1 inline h-4 w-4" /> Present
                    </button>
                    <button
                      onClick={() => toggleStudent(stu.id, "Absent")}
                      className={`rounded-lg px-3 py-2 text-sm font-medium ${!isPresent ? "bg-red-600 text-white" : "bg-slate-100"}`}
                    >
                      <UserX className="mr-1 inline h-4 w-4" /> Absent
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          <button
            onClick={() => setConfirmOpen(true)}
            disabled={batchStudents.length === 0}
            className="w-full rounded-xl bg-blue-600 py-3 font-medium text-white disabled:opacity-50"
          >
            <Send className="mr-1 inline h-4 w-4" /> Submit Attendance
          </button>

          {submittedResults && (
            <div className="rounded-xl bg-green-50 p-4 text-sm">
              <CheckCircle2 className="mr-1 inline h-4 w-4 text-green-600" />
              Submitted: {submittedResults.presentCount} Present,{" "}
              {submittedResults.absentCount} Absent.{" "}
              {submittedResults.sentLogs.length} WhatsApp alert(s) sent.
            </div>
          )}
        </div>
      )}

      {activeTab === "monthly" && (
        <div className="space-y-4">
          <AttendancePercentageBoard />
          <AttendanceExcel
            attendance={attendance.map((rec) => ({
              date: rec.date,
              studentName: students.find((s) => s.id === rec.studentId)?.name || "",
              status: rec.status,
            }))}
          />
        </div>
      )}

            {activeTab === "history" && (
        <div className="space-y-4">
          <div className="flex flex-wrap gap-3">
            <div className="relative">
              <Search className="absolute left-2 top-2.5 h-4 w-4 text-slate-400" />
              <input
                value={historySearch}
                onChange={(e) => setHistorySearch(e.target.value)}
                placeholder="Student search karo"
                className="rounded-lg border py-2 pl-8 pr-3"
              />
            </div>
            <select
              value={historyBatch}
              onChange={(e) => setHistoryBatch(e.target.value)}
              className="rounded-lg border px-3 py-2"
            >
              <option value="all">All Batches</option>
              {batches.map((b) => (
                <option key={b.id} value={b.id}>
                  {formatBatchLabel(b)}
                </option>
              ))}
            </select>
            <input
              type="date"
              value={historyDate}
              onChange={(e) => setHistoryDate(e.target.value)}
              className="rounded-lg border px-3 py-2"
            />
            <select
              value={historyStatus}
              onChange={(e) => setHistoryStatus(e.target.value)}
              className="rounded-lg border px-3 py-2"
            >
              <option value="all">All Status</option>
              <option value="Present">Present</option>
              <option value="Absent">Absent</option>
            </select>
          </div>

          <div className="space-y-2">
            {historyRows.length === 0 && (
              <p className="rounded-lg bg-slate-50 p-4 text-center text-sm text-slate-500">
                Koi record nahi mila.
              </p>
            )}
            {historyRows.map((r) => (
              <div
                key={r.id}
                className="flex items-center justify-between rounded-xl border p-3"
              >
                <div>
                  <p className="font-medium">{r.student?.name ?? "Student"}</p>
                  <p className="text-xs text-slate-500">
                    {r.batch ? formatBatchLabel(r.batch) : ""} •{" "}
                    {formatIndianDate(r.date)}
                  </p>
                </div>
                <span
                  className={`rounded-full px-3 py-1 text-xs font-medium ${r.status === "Present" ? "bg-green-100 text-green-700" : "bg-red-100 text-red-700"}`}
                >
                  {r.status === "Present" ? (
                    <Check className="mr-1 inline h-3 w-3" />
                  ) : (
                    <X className="mr-1 inline h-3 w-3" />
                  )}
                  {r.status}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {confirmOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-sm rounded-2xl bg-white p-5">
            <h2 className="text-lg font-bold">Attendance submit karein?</h2>
            <p className="mt-2 text-sm text-slate-600">
              {selectedBatch ? formatBatchLabel(selectedBatch) : ""} •{" "}
              {formatIndianDate(selectedDate)}
              <br />
              {summary.presentCount} Present, {summary.absentCount} Absent
            </p>
            <div className="mt-4 flex gap-2">
              <button
                onClick={() => setConfirmOpen(false)}
                className="flex-1 rounded-lg bg-slate-100 py-2 font-medium"
              >
                Cancel
              </button>
              <button
                onClick={handleConfirmSubmit}
                className="flex-1 rounded-lg bg-blue-600 py-2 font-medium text-white"
              >
                Submit
              </button>
            </div>
          </div>
        </div>
      )}

      {alertModalLogs.length > 0 && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-sm rounded-2xl bg-white p-5">
            <div className="flex items-center justify-between">
              <h2 className="font-bold">
                <MessageSquare className="mr-1 inline h-4 w-4 text-green-600" />
                WhatsApp Alert
              </h2>
              <button onClick={() => setAlertModalLogs([])}>
                <X className="h-5 w-5" />
              </button>
            </div>
            <p className="mt-3 whitespace-pre-wrap rounded-xl bg-green-50 p-3 text-sm">
              {(alertModalLogs[activeModalIndex] as any)?.message ?? "Message sent"}
            </p>
            <p className="mt-2 text-xs text-slate-500">
              {formatIndianDateTime(
                (alertModalLogs[activeModalIndex] as any)?.createdAt ??
                  new Date().toISOString()
              )}
            </p>
            {alertModalLogs.length > 1 && (
              <button
                onClick={() =>
                  setActiveModalIndex(
                    (activeModalIndex + 1) % alertModalLogs.length
                  )
                }
                className="mt-3 w-full rounded-lg bg-slate-100 py-2 text-sm font-medium"
              >
                Next ({activeModalIndex + 1}/{alertModalLogs.length})
              </button>
            )}
            <Link
              href="/dashboard/whatsapp"
              className="mt-3 block text-center text-sm text-blue-600"
            >
              WhatsApp logs dekho <ExternalLink className="inline h-3 w-3" />
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
