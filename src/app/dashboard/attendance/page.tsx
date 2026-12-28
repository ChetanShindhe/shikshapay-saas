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
