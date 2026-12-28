"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  Check,
  CheckCheck,
  ExternalLink,
  MessageSquare,
  Search,
  Send,
  ShieldCheck,
  XCircle,
} from "lucide-react";
import { EmptyState, StatCard } from "@/components/ui/StatCard";
import { StatusBadge, getWhatsAppTone } from "@/components/ui/StatusBadge";
import { WhatsAppPhonePreview } from "@/components/ui/WhatsAppPhonePreview";
import { useApp } from "@/context/AppContext";
import { apiFetch } from "@/lib/api";
import { buildAbsentAlertMessage, computeProjectedCumulativeStats } from "@/lib/attendance";
import { formatIndianDate, formatIndianDateTime, getTodayISO } from "@/lib/format";
import { buildWhatsAppDeepLink, openWhatsAppChat } from "@/lib/whatsapp";
import { WhatsAppMessageType } from "@/types";

const TEMPLATE_TYPES: WhatsAppMessageType[] = [
  "Student Absent Alert",
  "Fee Reminder",
  "Payment Confirmation",
];

export default function WhatsAppNotificationsPage() {
  const {
    whatsappLogs,
    students,
    batches,
    attendance,
    settings,
    sendWhatsAppSimulation,
    showToast,
  } = useApp();

  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [selectedTemplate, setSelectedTemplate] = useState<WhatsAppMessageType>("Student Absent Alert");
  const [testStudentId, setTestStudentId] = useState(students[0]?.id ?? "");
  const [cloudStatus, setCloudStatus] = useState<{
    cloudApiConfigured: boolean;
    webhookConfigured: boolean;
  } | null>(null);

  useEffect(() => {
    apiFetch<{ cloudApiConfigured: boolean; webhookConfigured: boolean }>("/api/whatsapp/status")
      .then(setCloudStatus)
      .catch(() => setCloudStatus(null));
  }, []);

  const counts = useMemo(() => {
    return {
      total: whatsappLogs.length,
      sent: whatsappLogs.filter((l) => l.status === "Sent").length,
      delivered: whatsappLogs.filter((l) => l.status === "Delivered").length,
      read: whatsappLogs.filter((l) => l.status === "Read").length,
      failed: whatsappLogs.filter((l) => l.status === "Failed").length,
    };
  }, [whatsappLogs]);

  const filteredLogs = useMemo(() => {
    return whatsappLogs
      .map((log) => ({
        ...log,
        student: students.find((s) => s.id === log.studentId),
      }))
      .filter((row) => {
        if (typeFilter !== "all" && row.messageType !== typeFilter) return false;
        if (statusFilter !== "all" && row.status !== statusFilter) return false;
        if (search.trim()) {
          const q = search.toLowerCase();
          return (
            row.parentName.toLowerCase().includes(q) ||
            (row.student?.name ?? "").toLowerCase().includes(q) ||
            row.content.toLowerCase().includes(q)
          );
        }
        return true;
      });
  }, [whatsappLogs, students, typeFilter, statusFilter, search]);

  const previewStudent = students.find((s) => s.id === testStudentId) ?? students[0];
  const previewBatch = batches.find((b) => b.id === previewStudent?.batchId);

  const templatePreviewText = useMemo(() => {
    if (!previewStudent) return "";
    if (selectedTemplate === "Student Absent Alert") {
      const stats = computeProjectedCumulativeStats(
        previewStudent.id,
        attendance,
        getTodayISO(),
        "Absent"
      );
      return buildAbsentAlertMessage({
        parentName: previewStudent.parentName,
        studentName: previewStudent.name,
        batchName: previewBatch?.name ?? "class",
        dateLabel: formatIndianDate(getTodayISO()),
        timing: previewBatch?.timing ?? "4:00 PM",
        instituteName: settings.instituteName,
        percentage: stats.percentage,
        attended: stats.attended,
        total: stats.total,
      });
    }
    if (selectedTemplate === "Fee Reminder") {
      return `Namaste ${previewStudent.parentName} ji,\nFriendly reminder: Monthly tuition fee of ₹${previewStudent.monthlyFee.toLocaleString(
        "en-IN"
      )} for ${previewStudent.name} is due on the ${previewStudent.billingDate}th.\n\nPay or enable UPI AutoPay via your Parent Portal.`;
    }
    return `Thank you ${previewStudent.parentName} ji!\nTuition fee of ₹${previewStudent.monthlyFee.toLocaleString(
      "en-IN"
    )} for ${previewStudent.name} has been received at ${settings.instituteName}.\n\nYour digital receipt is ready to download.`;
  }, [previewStudent, previewBatch, selectedTemplate, settings.instituteName, attendance]);

  const handleSimulateSend = async (launchApp = false) => {
    if (!previewStudent) return;
    if (launchApp) {
      openWhatsAppChat(previewStudent.parentPhone, templatePreviewText);
    }
    const sent = await sendWhatsAppSimulation(
      previewStudent.id,
      selectedTemplate,
      templatePreviewText
    );
    if (sent) {
      showToast({
        title: launchApp
          ? "Opened WhatsApp & Logged!"
          : sent.provider === "meta-cloud"
            ? "Sent via WhatsApp Cloud API!"
            : "WhatsApp Alert Logged!",
        description: `${selectedTemplate} for ${previewStudent.parentName} (+91 ${previewStudent.parentPhone}) — Status: ${sent.status}.`,
        variant: sent.status === "Failed" ? "error" : "whatsapp",
      });
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-navy-900">WhatsApp Notifications</h1>
          <p className="mt-1 text-sm text-slate-500">
            Send parent alerts via WhatsApp Cloud API or launch WhatsApp directly with pre-filled messages.
          </p>
        </div>

        <div
          className={`inline-flex items-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-semibold ${
            cloudStatus?.cloudApiConfigured
              ? "border-emerald-200 bg-emerald-50 text-emerald-800"
              : "border-teal-200 bg-teal-50 text-teal-800"
          }`}
        >
          <ShieldCheck className="h-4 w-4 shrink-0" />
          {cloudStatus?.cloudApiConfigured
            ? "Meta WhatsApp Cloud API Connected"
            : "Direct WhatsApp App (wa.me) Ready • Add Meta keys in backend/.env for auto-send"}
        </div>
      </div>

      {/* 5 Summary Cards */}
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
        <StatCard title="Total Messages" value={whatsappLogs.length > 0 ? counts.total : "—"} icon={MessageSquare} tone="navy" />
        <StatCard title="Sent" value={whatsappLogs.length > 0 ? counts.sent : "—"} icon={Send} tone="amber" />
        <StatCard title="Delivered" value={whatsappLogs.length > 0 ? counts.delivered : "—"} icon={Check} tone="emerald" />
        <StatCard title="Read" value={whatsappLogs.length > 0 ? counts.read : "—"} icon={CheckCheck} tone="sky" />
        <StatCard title="Failed" value={whatsappLogs.length > 0 ? counts.failed : "—"} icon={XCircle} tone="rose" />
      </div>

      {/* Template Preview + Simulator */}
      <div className="grid gap-6 rounded-2xl border border-slate-200/80 bg-white p-5 shadow-soft lg:grid-cols-12">
        <div className="space-y-4 lg:col-span-7">
          <div>
            <h2 className="text-base font-semibold text-navy-900">WhatsApp Message Templates</h2>
            <p className="text-xs text-slate-500">
              Preview automated parent templates and simulate sending a message.
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            {TEMPLATE_TYPES.map((type) => (
              <button
                key={type}
                type="button"
                onClick={() => setSelectedTemplate(type)}
                className={`rounded-xl px-3.5 py-2 text-xs font-semibold transition-colors ${
                  selectedTemplate === type
                    ? "bg-teal-600 text-white"
                    : "border border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100"
                }`}
              >
                {type}
              </button>
            ))}
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold text-slate-700">
                Preview for Student / Parent
              </label>
              <select
                value={testStudentId}
                onChange={(e) => setTestStudentId(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-teal-500"
              >
                {students.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name} ({s.parentName})
                  </option>
                ))}
              </select>
            </div>
            <div className="flex flex-wrap items-end gap-2">
              <button
                type="button"
                onClick={() => handleSimulateSend(true)}
                className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-xs font-semibold text-white shadow-sm hover:bg-emerald-700"
              >
                <ExternalLink className="h-3.5 w-3.5" />
                Send via WhatsApp App
              </button>
              <button
                type="button"
                onClick={() => handleSimulateSend(false)}
                className="inline-flex items-center justify-center gap-2 rounded-xl border border-teal-200 bg-teal-50 px-4 py-2.5 text-xs font-semibold text-teal-800 hover:bg-teal-100"
              >
                <Send className="h-3.5 w-3.5" />
                {cloudStatus?.cloudApiConfigured ? "Auto-Send API" : "Log Only"}
              </button>
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-xs text-slate-600">
            <p className="font-semibold text-navy-900">Template Body:</p>
            <p className="mt-1 whitespace-pre-line leading-relaxed">{templatePreviewText}</p>
          </div>
        </div>

        <div className="flex items-center justify-center lg:col-span-5">
          <WhatsAppPhonePreview
            instituteName={settings.instituteName}
            recipientLabel={previewStudent?.parentName ?? "Parent"}
            message={templatePreviewText}
          />
        </div>
      </div>

      {/* Filters & History Table */}
      <div className="grid gap-3 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-soft sm:grid-cols-12">
        <div className="relative sm:col-span-6">
          <Search className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-slate-400" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search parent, student, or message content..."
            className="w-full rounded-xl border border-slate-200 py-2 pl-9 pr-3 text-sm outline-none focus:border-teal-500"
          />
        </div>

        <div className="sm:col-span-3">
          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-teal-500"
          >
            <option value="all">All Message Types</option>
            <option value="Student Absent Alert">Student Absent Alert</option>
            <option value="Fee Reminder">Fee Reminder</option>
            <option value="Payment Confirmation">Payment Confirmation</option>
            <option value="AutoPay Mandate Link">AutoPay Mandate Link</option>
          </select>
        </div>

        <div className="sm:col-span-3">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-teal-500"
          >
            <option value="all">All Delivery Statuses</option>
            <option value="Read">Read</option>
            <option value="Delivered">Delivered</option>
            <option value="Sent">Sent</option>
            <option value="Failed">Failed</option>
          </select>
        </div>
      </div>

      {filteredLogs.length === 0 ? (
        <EmptyState
          icon={MessageSquare}
          title="No WhatsApp logs found"
          description="Try clearing your filters or send a simulated test message above."
        />
      ) : (
        <div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-soft">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-100 bg-slate-50/70 text-xs font-semibold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-5 py-3.5">Parent & Student</th>
                  <th className="px-5 py-3.5">Message Type</th>
                  <th className="px-5 py-3.5">Message Content</th>
                  <th className="px-5 py-3.5">Date & Time</th>
                  <th className="px-5 py-3.5">Delivery Status</th>
                  <th className="px-5 py-3.5 text-right">WhatsApp App</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredLogs.map((log) => (
                  <tr key={log.id} className="hover:bg-slate-50/70">
                    <td className="px-5 py-3.5 whitespace-nowrap">
                      <p className="font-semibold text-navy-900">{log.parentName}</p>
                      <p className="text-xs text-slate-500">
                        {log.student?.name ?? (log.id.startsWith("wa-sub-") ? "SaaS Subscription" : "Student")} • +91 {log.parentPhone}
                      </p>
                    </td>
                    <td className="px-5 py-3.5 whitespace-nowrap">
                      <span className="rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-700">
                        {log.messageType}
                      </span>
                      <p className="mt-1 text-[10px] text-slate-400">
                        {log.provider === "meta-cloud" ? "Meta Cloud API" : "App / Simulated"}
                      </p>
                    </td>
                    <td className="px-5 py-3.5 max-w-md text-xs leading-relaxed text-slate-600">
                      {log.content}
                      {log.errorDetail && (
                        <p className="mt-1 text-[11px] font-medium text-rose-600">
                          Error: {log.errorDetail}
                        </p>
                      )}
                    </td>
                    <td className="px-5 py-3.5 text-xs text-slate-500 whitespace-nowrap">
                      {formatIndianDateTime(log.timestamp)}
                    </td>
                    <td className="px-5 py-3.5">
                      <StatusBadge label={log.status} tone={getWhatsAppTone(log.status)} />
                    </td>
                    <td className="px-5 py-3.5 text-right whitespace-nowrap">
                      <a
                        href={buildWhatsAppDeepLink(log.parentPhone, log.content)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1.5 text-xs font-semibold text-emerald-700 hover:bg-emerald-100"
                      >
                        Open Chat
                        <ExternalLink className="h-3 w-3" />
                      </a>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
