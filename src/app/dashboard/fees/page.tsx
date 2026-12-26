"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  ExternalLink,
  FileText,
  IndianRupee,
  MessageSquare,
  QrCode,
  Search,
  Upload,
} from "lucide-react";
import { Modal } from "@/components/ui/Modal";
import { ReceiptModal } from "@/components/ui/ReceiptModal";
import { EmptyState, StatCard } from "@/components/ui/StatCard";
import { StatusBadge, getPaymentTone } from "@/components/ui/StatusBadge";
import { useApp } from "@/context/AppContext";
import { formatIndianDate, formatINR, getActiveBillingMonth } from "@/lib/format";
import {
  isValidUpiIdentifier,
  normalizeUpiInput,
} from "@/lib/upi";
import { buildWhatsAppDeepLink } from "@/lib/whatsapp";
import { PaymentMethod, PaymentRecord } from "@/types";

const MANUAL_PAYMENT_METHODS: PaymentMethod[] = [
  "PhonePe UPI",
  "Google Pay UPI",
  "UPI Manual",
  "Cash",
  "Bank Transfer",
];

export default function FeesPage() {
  const {
    payments,
    students,
    batches,
    settings,
    realtimeConnected,
    markPaymentPaid,
    sendFeeReminder,
    showToast,
  } = useApp();

  const activeBillingMonth = useMemo(
    () => getActiveBillingMonth(settings, payments),
    [settings, payments]
  );

  const availableBillingMonths = useMemo(() => {
    const months = new Set<string>([activeBillingMonth]);
    payments.forEach((p) => {
      if (p.billingMonth) months.add(p.billingMonth);
    });
    return Array.from(months);
  }, [activeBillingMonth, payments]);

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [monthFilter, setMonthFilter] = useState(activeBillingMonth);

  useEffect(() => {
    setMonthFilter(activeBillingMonth);
  }, [activeBillingMonth]);
  const [dateFilter, setDateFilter] = useState("");
  const [receiptPayment, setReceiptPayment] = useState<PaymentRecord | null>(null);
  const [markPaidTarget, setMarkPaidTarget] = useState<{
    payment: PaymentRecord;
    studentName: string;
  } | null>(null);
  const [selectedPayMethod, setSelectedPayMethod] = useState<PaymentMethod>("PhonePe UPI");
  const [utrInput, setUtrInput] = useState("");
  const [submittingPaid, setSubmittingPaid] = useState(false);

  // Realtime UPI QR Collector Modal state
  const [qrModalOpen, setQrModalOpen] = useState(false);
  const [qrStudentId, setQrStudentId] = useState("");
  const [qrPaymentId, setQrPaymentId] = useState<string | null>(null);
  const [qrAmount, setQrAmount] = useState<number>(2500);
  const [qrPayeeMode, setQrPayeeMode] = useState<"upiId" | "upiNumber" | "manual">("upiId");
  const [qrManualPayee, setQrManualPayee] = useState("");
  const [qrCopied, setQrCopied] = useState(false);

  const openQrCollector = (payment?: PaymentRecord, studentId?: string) => {
    const stu = students.find((s) => s.id === (studentId ?? payment?.studentId ?? students[0]?.id));
    setQrStudentId(stu?.id ?? "");
    setQrPaymentId(payment?.id ?? null);
    setQrAmount(payment?.amount ?? stu?.monthlyFee ?? 2500);
    setQrPayeeMode("upiId");
    setQrManualPayee("");
    setQrCopied(false);
    setQrModalOpen(true);
  };

  const qrStudent = students.find((s) => s.id === qrStudentId) ?? students[0] ?? null;
  const activeQrPayment = qrPaymentId
    ? payments.find((p) => p.id === qrPaymentId) ?? null
    : qrStudent
      ? payments.find((p) => p.studentId === qrStudent.id && p.status !== "Paid") ?? null
      : null;

  const qrResolvedPayee = (() => {
    if (qrPayeeMode === "manual" && isValidUpiIdentifier(qrManualPayee)) {
      return normalizeUpiInput(qrManualPayee);
    }
    if (qrPayeeMode === "upiNumber" && settings.upiNumber?.trim()) {
      return normalizeUpiInput(settings.upiNumber);
    }
    return settings.upiId;
  })();

  const qrPortalUrl =
    typeof window !== "undefined" && qrStudent
      ? `${window.location.origin}/parent/${qrStudent.slug}`
      : qrStudent
        ? `/parent/${qrStudent.slug}`
        : "";

  const openMarkPaidModal = (payment: PaymentRecord, studentName: string) => {
    setMarkPaidTarget({ payment, studentName });
    setSelectedPayMethod("PhonePe UPI");
    setUtrInput("");
  };

  const handleConfirmMarkPaid = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!markPaidTarget) return;
    setSubmittingPaid(true);
    try {
      const ok = await markPaymentPaid(
        markPaidTarget.payment.id,
        selectedPayMethod,
        utrInput.trim() || undefined
      );
      if (ok) {
        showToast({
          title: "Payment recorded",
          description: `${markPaidTarget.studentName}'s fee marked Paid via ${selectedPayMethod}.`,
          variant: "success",
        });
        setMarkPaidTarget(null);
      }
    } finally {
      setSubmittingPaid(false);
    }
  };

  const summary = useMemo(() => {
    const scope =
      monthFilter === "all" ? payments : payments.filter((p) => p.billingMonth === monthFilter);
    const total = scope.reduce((a, p) => a + p.amount, 0);
    const collected = scope.filter((p) => p.status === "Paid").reduce((a, p) => a + p.amount, 0);
    const pending = scope
      .filter((p) => p.status === "Pending" || p.status === "Failed")
      .reduce((a, p) => a + p.amount, 0);
    const overdue = scope.filter((p) => p.status === "Overdue").reduce((a, p) => a + p.amount, 0);
    return { total, collected, pending, overdue };
  }, [payments, monthFilter]);

  const enrichedPayments = useMemo(() => {
    return payments
      .map((p) => {
        const student = students.find((s) => s.id === p.studentId);
        const batch = batches.find((b) => b.id === student?.batchId);
        return { ...p, student, batch };
      })
      .filter((row) => {
        if (monthFilter !== "all" && row.billingMonth !== monthFilter) return false;
        if (statusFilter !== "all" && row.status !== statusFilter) return false;
        if (dateFilter && row.paymentDate !== dateFilter) return false;
        if (search.trim()) {
          const q = search.toLowerCase();
          return (
            row.student?.name.toLowerCase().includes(q) ||
            row.receiptNo.toLowerCase().includes(q)
          );
        }
        return true;
      });
  }, [payments, students, batches, monthFilter, statusFilter, dateFilter, search]);

  const receiptStudent = receiptPayment
    ? students.find((s) => s.id === receiptPayment.studentId) ?? null
    : null;
  const receiptBatch = receiptStudent
    ? batches.find((b) => b.id === receiptStudent.batchId)?.name
    : undefined;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-navy-900">Fee Management</h1>
          <p className="mt-1 text-sm text-slate-500">
            Track monthly tuition fee collections, overdue accounts, reminders, and live UPI QR collection.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <span
            className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold ${
              realtimeConnected
                ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                : "border-slate-200 bg-white text-slate-600"
            }`}
          >
            <span
              className={`h-2 w-2 rounded-full ${
                realtimeConnected ? "animate-pulse bg-emerald-500" : "bg-slate-400"
              }`}
            />
            {realtimeConnected ? "Live QR Sync Active" : "Sync Reconnecting..."}
          </span>

          <button
            type="button"
            onClick={() => openQrCollector()}
            className="inline-flex items-center gap-2 rounded-xl bg-teal-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-teal-700"
          >
            <QrCode className="h-4 w-4" />
            Quick Collect QR
          </button>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          title="Total Fees"
          value={payments.length > 0 ? formatINR(summary.total) : "—"}
          subtitle={payments.length > 0 ? (monthFilter === "all" ? "All months" : monthFilter) : "No fee records yet"}
          icon={IndianRupee}
          tone="navy"
        />
        <StatCard
          title="Collected Fees"
          value={payments.length > 0 ? formatINR(summary.collected) : "—"}
          subtitle="Settled via UPI / Cash"
          icon={CheckCircle2}
          tone="emerald"
        />
        <StatCard
          title="Pending Fees"
          value={payments.length > 0 ? formatINR(summary.pending) : "—"}
          subtitle="Scheduled / Failed"
          icon={Clock}
          tone="amber"
        />
        <StatCard
          title="Overdue Fees"
          value={payments.length > 0 ? formatINR(summary.overdue) : "—"}
          subtitle="Action required"
          icon={AlertTriangle}
          tone="rose"
        />
      </div>

      {/* Filters */}
      <div className="grid gap-3 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-soft sm:grid-cols-2 lg:grid-cols-4">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-slate-400" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search student or receipt..."
            className="w-full rounded-xl border border-slate-200 py-2 pl-9 pr-3 text-sm outline-none focus:border-teal-500"
          />
        </div>

        <select
          value={monthFilter}
          onChange={(e) => setMonthFilter(e.target.value)}
          className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-teal-500"
        >
          <option value="all">All Billing Months</option>
          {availableBillingMonths.map((m) => (
            <option key={m} value={m}>
              {m}
            </option>
          ))}
        </select>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-teal-500"
        >
          <option value="all">All Payment Statuses</option>
          <option value="Paid">Paid</option>
          <option value="Pending">Pending</option>
          <option value="Failed">Failed</option>
          <option value="Overdue">Overdue</option>
        </select>

        <input
          type="date"
          value={dateFilter}
          onChange={(e) => setDateFilter(e.target.value)}
          className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-teal-500"
        />
      </div>

      {/* Table */}
      {enrichedPayments.length === 0 ? (
        <EmptyState
          icon={IndianRupee}
          title="No fee records match your filters"
          description="Clear the date or status filters to see all payment records."
          action={
            <button
              type="button"
              onClick={() => {
                setSearch("");
                setStatusFilter("all");
                setDateFilter("");
              }}
              className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-navy-900"
            >
              Reset Filters
            </button>
          }
        />
      ) : (
        <div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-soft">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-100 bg-slate-50/70 text-xs font-semibold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-5 py-3.5">Student Name</th>
                  <th className="px-5 py-3.5">Billing Month</th>
                  <th className="px-5 py-3.5">Amount</th>
                  <th className="px-5 py-3.5">Payment Date</th>
                  <th className="px-5 py-3.5">Payment Method</th>
                  <th className="px-5 py-3.5">Payment Status</th>
                  <th className="px-5 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {enrichedPayments.map((row) => (
                  <tr key={row.id} className="hover:bg-slate-50/70">
                    <td className="px-5 py-3.5">
                      <p className="font-semibold text-navy-900">
                        {row.student?.name ?? "Unknown Student"}
                      </p>
                      <p className="text-xs text-slate-500">{row.batch?.name ?? "—"}</p>
                    </td>
                    <td className="px-5 py-3.5 text-slate-700">{row.billingMonth}</td>
                    <td className="px-5 py-3.5 font-bold text-navy-900 tabular-nums">
                      {formatINR(row.amount)}
                    </td>
                    <td className="px-5 py-3.5 text-slate-600 whitespace-nowrap">
                      {formatIndianDate(row.paymentDate)}
                    </td>
                    <td className="px-5 py-3.5 text-slate-600">{row.method}</td>
                    <td className="px-5 py-3.5">
                      <StatusBadge label={row.status} tone={getPaymentTone(row.status)} />
                    </td>
                    <td className="px-5 py-3.5">
                      <div className="flex items-center justify-end gap-2">
                        {row.status === "Paid" ? (
                          <button
                            type="button"
                            onClick={() => setReceiptPayment(row)}
                            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-semibold text-navy-900 hover:bg-slate-50"
                          >
                            <FileText className="h-3.5 w-3.5 text-teal-600" />
                            Receipt
                          </button>
                        ) : (
                          <>
                            <button
                              type="button"
                              onClick={() => openQrCollector(row, row.student?.id)}
                              title="Show Live UPI QR Code"
                              className="inline-flex items-center gap-1 rounded-lg border border-purple-200 bg-purple-50 px-2.5 py-1.5 text-xs font-semibold text-purple-800 hover:bg-purple-100"
                            >
                              <QrCode className="h-3.5 w-3.5" />
                              QR
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                openMarkPaidModal(row, row.student?.name ?? "Student")
                              }
                              className="rounded-lg bg-teal-600 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-teal-700"
                            >
                              Mark Paid
                            </button>
                            {row.student && (
                              <>
                                <button
                                  type="button"
                                  onClick={() => {
                                    sendFeeReminder(row.student!.id, row.amount);
                                    showToast({
                                      title: "Reminder logged",
                                      description: `Fee reminder triggered for ${row.student!.parentName}.`,
                                      variant: "info",
                                    });
                                  }}
                                  title="Send / Log WhatsApp Reminder"
                                  className="rounded-lg border border-teal-200 bg-teal-50 p-1.5 text-teal-700 hover:bg-teal-100"
                                >
                                  <MessageSquare className="h-3.5 w-3.5" />
                                </button>
                                <a
                                  href={buildWhatsAppDeepLink(
                                    row.student.parentPhone,
                                    `Namaste ${row.student.parentName} ji, gentle reminder: monthly tuition fee of ₹${row.amount.toLocaleString(
                                      "en-IN"
                                    )} for ${row.student.name} (${row.billingMonth}) is pending at ${settings.instituteName}.`
                                  )}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  title="Send directly in WhatsApp App"
                                  className="inline-flex items-center gap-1 rounded-lg border border-emerald-200 bg-emerald-50 px-2 py-1.5 text-xs font-semibold text-emerald-700 hover:bg-emerald-100"
                                >
                                  WA
                                  <ExternalLink className="h-3 w-3" />
                                </a>
                              </>
                            )}
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <ReceiptModal
        open={receiptPayment !== null}
        onClose={() => setReceiptPayment(null)}
        payment={receiptPayment}
        student={receiptStudent}
        batchName={receiptBatch}
        settings={settings}
      />

      <Modal
        open={qrModalOpen}
        onClose={() => setQrModalOpen(false)}
        title="Realtime UPI QR Collector"
        description="QR code updates live as you change student, amount, or receiver UPI ID / number."
        size="md"
      >
        <div className="space-y-4">
          <div className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs">
            <span className="inline-flex items-center gap-1.5 font-semibold text-navy-900">
              <span
                className={`h-2 w-2 rounded-full ${
                  realtimeConnected ? "animate-pulse bg-emerald-500" : "bg-amber-500"
                }`}
              />
              {realtimeConnected
                ? "Listening in real time for payment confirmation"
                : "Live SSE stream connecting..."}
            </span>
            <span className="font-mono font-semibold text-slate-600">{qrResolvedPayee}</span>
          </div>

          {activeQrPayment && activeQrPayment.status === "Paid" && qrPaymentId === activeQrPayment.id ? (
            <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-5 text-center">
              <CheckCircle2 className="mx-auto h-10 w-10 text-emerald-600" />
              <p className="mt-2 text-base font-bold text-emerald-950">
                Payment Received in Real Time!
              </p>
              <p className="mt-1 text-xs text-emerald-800">
                {qrStudent?.name} • {formatINR(activeQrPayment.amount)} via {activeQrPayment.method}
                {activeQrPayment.transactionRef ? ` (${activeQrPayment.transactionRef})` : ""}
              </p>
              <div className="mt-4 flex justify-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setQrModalOpen(false);
                    setReceiptPayment(activeQrPayment);
                  }}
                  className="rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
                >
                  Open Receipt
                </button>
                <button
                  type="button"
                  onClick={() => setQrModalOpen(false)}
                  className="rounded-xl border border-emerald-300 bg-white px-4 py-2 text-xs font-semibold text-emerald-800"
                >
                  Close
                </button>
              </div>
            </div>
          ) : (
            <>
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-semibold text-slate-700">Student</label>
                  <select
                    value={qrStudent?.id ?? ""}
                    onChange={(e) => {
                      const stu = students.find((s) => s.id === e.target.value);
                      setQrStudentId(e.target.value);
                      setQrPaymentId(null);
                      if (stu) setQrAmount(stu.monthlyFee);
                    }}
                    className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-teal-500"
                  >
                    {students.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name} ({s.parentName})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700">
                    Live Amount (₹)
                  </label>
                  <input
                    type="number"
                    min={1}
                    value={qrAmount}
                    onChange={(e) => setQrAmount(Number(e.target.value))}
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm font-bold outline-none focus:border-teal-500 tabular-nums"
                  />
                </div>
              </div>

              <div>
                <p className="text-xs font-semibold text-slate-700">Receive To</p>
                <div className="mt-1.5 flex flex-wrap gap-1.5">
                  <button
                    type="button"
                    onClick={() => setQrPayeeMode("upiId")}
                    className={`rounded-lg border px-2.5 py-1 text-[11px] font-semibold ${
                      qrPayeeMode === "upiId"
                        ? "border-teal-600 bg-teal-50 text-teal-800"
                        : "border-slate-200 bg-white text-slate-600"
                    }`}
                  >
                    {settings.upiId}
                  </button>
                  {settings.upiNumber?.trim() && (
                    <button
                      type="button"
                      onClick={() => setQrPayeeMode("upiNumber")}
                      className={`rounded-lg border px-2.5 py-1 text-[11px] font-semibold ${
                        qrPayeeMode === "upiNumber"
                          ? "border-teal-600 bg-teal-50 text-teal-800"
                          : "border-slate-200 bg-white text-slate-600"
                      }`}
                    >
                      UPI No: {settings.upiNumber}
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setQrPayeeMode("manual")}
                    className={`rounded-lg border px-2.5 py-1 text-[11px] font-semibold ${
                      qrPayeeMode === "manual"
                        ? "border-teal-600 bg-teal-50 text-teal-800"
                        : "border-slate-200 bg-white text-slate-600"
                    }`}
                  >
                    Enter UPI Number Manually
                  </button>
                </div>
                {qrPayeeMode === "manual" && (
                  <input
                    value={qrManualPayee}
                    onChange={(e) => setQrManualPayee(e.target.value)}
                    placeholder="Enter 10-digit UPI number or UPI ID (e.g. name@ybl)"
                    className="mt-2 w-full rounded-xl border border-slate-200 px-3 py-2 font-mono text-xs outline-none focus:border-teal-500"
                  />
                )}
              </div>

              <div className="flex flex-col items-center rounded-2xl border border-slate-200 bg-slate-50/70 p-4 text-center">
                {settings.phonepeQrUrl ? (
                  <>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={settings.phonepeQrUrl}
                      alt="Uploaded PhonePe QR code"
                      className="h-52 w-52 rounded-xl border border-slate-200 bg-white object-contain p-1 shadow-soft"
                    />
                    <p className="mt-2.5 text-sm font-bold text-navy-900 tabular-nums">
                      {formatINR(Math.max(1, Number(qrAmount) || 1))} • {qrStudent?.name ?? "Student"}
                    </p>
                    <p className="text-[11px] text-slate-500">
                      Showing your uploaded PhonePe QR code ({qrResolvedPayee}).
                    </p>
                  </>
                ) : (
                  <div className="py-4 space-y-2.5">
                    <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-2xl bg-purple-100 text-purple-700">
                      <Upload className="h-5 w-5" />
                    </div>
                    <p className="text-sm font-bold text-navy-900">
                      No PhonePe QR Uploaded Yet
                    </p>
                    <p className="text-xs text-slate-500">
                      Upload or drag &amp; drop your PhonePe QR image in Settings so it appears here automatically.
                    </p>
                    <Link
                      href="/dashboard/settings#upi"
                      onClick={() => setQrModalOpen(false)}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-purple-600 px-4 py-2 text-xs font-semibold text-white hover:bg-purple-700"
                    >
                      <Upload className="h-3.5 w-3.5" />
                      Upload PhonePe QR in Settings
                    </Link>
                  </div>
                )}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3">
                <div className="flex flex-wrap gap-2">
                  {qrPortalUrl && (
                    <button
                      type="button"
                      onClick={() => {
                        navigator.clipboard?.writeText(qrPortalUrl);
                        setQrCopied(true);
                        showToast({ title: "Parent Pay link copied", variant: "info" });
                      }}
                      className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-navy-900 hover:bg-slate-50"
                    >
                      {qrCopied ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
                      {qrCopied ? "Copied Link" : "Copy Parent Link"}
                    </button>
                  )}
                  {qrStudent && (
                    <a
                      href={buildWhatsAppDeepLink(
                        qrStudent.parentPhone,
                        `Namaste ${qrStudent.parentName} ji, please scan QR or pay ${formatINR(
                          Math.max(1, Number(qrAmount) || 1)
                        )} for ${qrStudent.name} using PhonePe / GPay here: ${qrPortalUrl}`
                      )}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 rounded-xl bg-emerald-600 px-3 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
                    >
                      Send on WhatsApp
                      <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                  )}
                </div>

                {activeQrPayment && activeQrPayment.status !== "Paid" && (
                  <button
                    type="button"
                    onClick={() => {
                      setQrModalOpen(false);
                      openMarkPaidModal(activeQrPayment, qrStudent?.name ?? "Student");
                    }}
                    className="rounded-xl bg-teal-600 px-4 py-2 text-xs font-semibold text-white hover:bg-teal-700"
                  >
                    Record Paid
                  </button>
                )}
              </div>
            </>
          )}
        </div>
      </Modal>

      <Modal
        open={markPaidTarget !== null}
        onClose={() => setMarkPaidTarget(null)}
        title="Record Fee Payment"
        description={
          markPaidTarget
            ? `${markPaidTarget.studentName} • ${markPaidTarget.payment.billingMonth} (${formatINR(
                markPaidTarget.payment.amount
              )})`
            : undefined
        }
        size="sm"
      >
        <form onSubmit={handleConfirmMarkPaid} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700">
              Payment Method
            </label>
            <div className="mt-2 grid grid-cols-2 gap-2">
              {MANUAL_PAYMENT_METHODS.map((method) => {
                const active = selectedPayMethod === method;
                return (
                  <button
                    key={method}
                    type="button"
                    onClick={() => setSelectedPayMethod(method)}
                    className={`rounded-xl border px-3 py-2 text-xs font-semibold transition-colors ${
                      active
                        ? "border-teal-600 bg-teal-50 text-teal-800"
                        : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                    }`}
                  >
                    {method}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700">
              UTR / Transaction Reference (optional)
            </label>
            <input
              value={utrInput}
              onChange={(e) => setUtrInput(e.target.value)}
              placeholder="e.g. 435812349012"
              className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-teal-500"
            />
          </div>

          <div className="flex items-center justify-end gap-3 border-t border-slate-100 pt-4">
            <button
              type="button"
              onClick={() => setMarkPaidTarget(null)}
              className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submittingPaid}
              className="rounded-xl bg-teal-600 px-5 py-2 text-sm font-semibold text-white hover:bg-teal-700 disabled:opacity-60"
            >
              {submittingPaid ? "Saving..." : "Confirm Paid"}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
