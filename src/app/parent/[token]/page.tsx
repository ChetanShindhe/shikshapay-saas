"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import {
  ArrowLeft,
  CalendarCheck2,
  Check,
  CheckCircle2,
  Copy,
  Download,
  ExternalLink,
  GraduationCap,
  IndianRupee,
  Loader2,
  Lock,
  QrCode,
  ShieldCheck,
  Smartphone,
} from "lucide-react";
import { Modal } from "@/components/ui/Modal";
import { ReceiptModal } from "@/components/ui/ReceiptModal";
import { StatusBadge, getAutoPayTone, getPaymentTone } from "@/components/ui/StatusBadge";
import { useApp } from "@/context/AppContext";
import { apiFetch } from "@/lib/api";
import {
  computeStudentAttendanceStats,
  formatMonthLabel,
  getAttendanceBarColor,
  getAttendancePercentageTone,
  getAvailableAttendanceMonths,
  getMonthKey,
} from "@/lib/attendance";
import { formatIndianDate, formatINR, formatOrdinalDay, getTodayISO } from "@/lib/format";
import {
  UPI_APP_OPTIONS,
  UpiAppOption,
  buildUpiLinks,
  isValidUpiIdentifier,
  isValidUtr,
  normalizeUpiInput,
} from "@/lib/upi";
import {
  AttendanceRecord,
  Batch,
  MandateRecord,
  PaymentRecord,
  Student,
  TeacherSettings,
  WhatsAppLog,
} from "@/types";

interface ParentPortalPayload {
  student: Student;
  batch: Batch | null;
  mandate: MandateRecord | null;
  attendance: AttendanceRecord[];
  payments: PaymentRecord[];
  switcherStudents: { id: string; slug: string; name: string; autoPayStatus: string }[];
  settings: Pick<
    TeacherSettings,
    | "teacherName"
    | "teacherPhotoUrl"
    | "instituteName"
    | "instituteCity"
    | "instituteAddress"
    | "phone"
    | "upiId"
    | "upiNumber"
    | "phonepeQrUrl"
    | "academicYear"
    | "currentBillingMonth"
  >;
}

export default function ParentActionPortalPage() {
  const params = useParams<{ token: string }>();
  const router = useRouter();
  const { settings: fallbackSettings, showToast } = useApp();

  const token = params?.token ?? "demo-aarav-sharma";
  const [portalData, setPortalData] = useState<ParentPortalPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [attendanceMonth, setAttendanceMonth] = useState("all");

  const [receiptPayment, setReceiptPayment] = useState<PaymentRecord | null>(null);
  const [autoPayModalOpen, setAutoPayModalOpen] = useState(false);
  const [selectedApp, setSelectedApp] = useState<UpiAppOption>(UPI_APP_OPTIONS[0]);
  const [upiInput, setUpiInput] = useState("parent@ybl");
  const [processing, setProcessing] = useState(false);

  const [upiPayModalOpen, setUpiPayModalOpen] = useState(false);
  const [payApp, setPayApp] = useState<UpiAppOption>(UPI_APP_OPTIONS[0]);
  const [targetPayInvoice, setTargetPayInvoice] = useState<PaymentRecord | null>(null);
  const [payeeMode, setPayeeMode] = useState<"upiId" | "upiNumber" | "manual">("upiId");
  const [manualPayeeInput, setManualPayeeInput] = useState("");
  const [payerUpiInput, setPayerUpiInput] = useState("");
  const [utrInput, setUtrInput] = useState("");
  const [payingNow, setPayingNow] = useState(false);
  const [copiedUpi, setCopiedUpi] = useState(false);
  const [liveSynced, setLiveSynced] = useState(false);

  const loadPortal = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const data = await apiFetch<ParentPortalPayload>(
        `/api/parent/${encodeURIComponent(token)}`
      );
      setPortalData(data);
      setUpiInput(
        data.mandate?.upiHandle ??
        `${data.student.parentName.toLowerCase().replace(/\s+/g, ".")}${UPI_APP_OPTIONS[0].defaultSuffix}`
      );
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : "Could not load parent portal.");
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    loadPortal();
  }, [loadPortal]);

  useEffect(() => {
    if (typeof EventSource === "undefined") return;
    const source = new EventSource(`/api/parent/${encodeURIComponent(token)}/stream`);

    source.addEventListener("connected", () => setLiveSynced(true));
    source.addEventListener("payment", (event: MessageEvent) => {
      try {
        const data = JSON.parse(event.data) as {
          payment?: PaymentRecord;
          student?: Student | null;
        };
        const incoming = data.payment;
        if (!incoming) return;

        setPortalData((prev) => {
          if (!prev) return prev;
          const exists = prev.payments.some((p) => p.id === incoming.id);
          return {
            ...prev,
            student: data.student ?? prev.student,
            payments: exists
              ? prev.payments.map((p) => (p.id === incoming.id ? incoming : p))
              : [incoming, ...prev.payments],
          };
        });
      } catch {
        // Ignore malformed SSE frames
      }
    });
    source.onerror = () => setLiveSynced(false);

    return () => {
      setLiveSynced(false);
      source.close();
    };
  }, [token]);

  const student = portalData?.student ?? null;
  const batch = portalData?.batch ?? null;
  const mandate = portalData?.mandate ?? null;
  const attendance = portalData?.attendance ?? [];
  const payments = portalData?.payments ?? [];

  const availableMonths = useMemo(() => getAvailableAttendanceMonths(attendance), [attendance]);

  const studentAttendance = useMemo(() => {
    return attendance
      .filter((a) => {
        if (attendanceMonth !== "all" && getMonthKey(a.date) !== attendanceMonth) return false;
        return true;
      })
      .sort((a, b) => (a.date < b.date ? 1 : -1));
  }, [attendance, attendanceMonth]);

  const monthlyStats = useMemo(() => {
    if (!student) return { total: 0, attended: 0, absent: 0, percentage: null, firstClassDate: null };
    return computeStudentAttendanceStats(student.id, attendance, {
      monthKey: attendanceMonth,
    });
  }, [student, attendance, attendanceMonth]);

  const latestPaidPayment = payments.find((p) => p.status === "Paid") ?? null;
  const latestUnpaidPayment = payments.find((p) => p.status !== "Paid") ?? null;

  if (loading) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-slate-100/80 p-6">
        <Loader2 className="h-8 w-8 animate-spin text-teal-600" />
        <p className="mt-3 text-sm font-semibold text-navy-900">Loading Parent Portal...</p>
      </div>
    );
  }

  if (loadError || !student) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 p-6">
        <div className="max-w-md rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-card">
          <h1 className="text-xl font-bold text-navy-900">Portal Link Unavailable</h1>
          <p className="mt-2 text-sm text-slate-500">
            {loadError ?? "This parent link could not be matched to a student record."}
          </p>
          <div className="mt-5 flex flex-wrap justify-center gap-3">
            <button
              type="button"
              onClick={loadPortal}
              className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-navy-900"
            >
              Retry
            </button>
            <Link
              href="/parent/demo-aarav-sharma"
              className="rounded-xl bg-teal-600 px-5 py-2.5 text-sm font-semibold text-white"
            >
              Open Aarav Sharma Demo Portal
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const instituteSettings: TeacherSettings = {
    ...fallbackSettings,
    ...portalData?.settings,
  };
  const activeYear = instituteSettings.academicYear || "2026";
  const nextYear = String((Number(activeYear) || 2026) + 1);
  const nextBillingLabel = `${formatOrdinalDay(student.billingDate)} Jan ${nextYear}`;
  const activePayInvoice = targetPayInvoice ?? latestUnpaidPayment;
  const payableAmount = activePayInvoice?.amount ?? student.monthlyFee;
  const payableMonthLabel =
    activePayInvoice?.billingMonth ??
    instituteSettings.currentBillingMonth ??
    `January ${nextYear}`;
  const resolvedPayeeUpi = (() => {
    if (payeeMode === "manual" && isValidUpiIdentifier(manualPayeeInput)) {
      return normalizeUpiInput(manualPayeeInput);
    }
    if (payeeMode === "upiNumber" && instituteSettings.upiNumber?.trim()) {
      return normalizeUpiInput(instituteSettings.upiNumber);
    }
    return instituteSettings.upiId;
  })();

  const upiLinks = buildUpiLinks({
    payeeUpiId: resolvedPayeeUpi,
    payeeName: instituteSettings.instituteName,
    amount: payableAmount,
    note: `${student.name} - ${payableMonthLabel}`,
    transactionRef: activePayInvoice?.receiptNo ?? `FEE-${student.id}`,
  });

  const openPayModal = (app: UpiAppOption, invoice: PaymentRecord | null = latestUnpaidPayment) => {
    setPayApp(app);
    setTargetPayInvoice(invoice);
    setPayeeMode("upiId");
    setManualPayeeInput("");
    setPayerUpiInput("");
    setUtrInput("");
    setCopiedUpi(false);
    setUpiPayModalOpen(true);
  };

  const handleCopyUpiId = () => {
    navigator.clipboard?.writeText(resolvedPayeeUpi);
    setCopiedUpi(true);
    showToast({ title: "UPI ID / Number copied", variant: "info" });
  };

  const handleConfirmUpiPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (payeeMode === "manual" && !isValidUpiIdentifier(manualPayeeInput)) {
      showToast({
        title: "Invalid Receiver UPI",
        description: "Enter a valid receiver UPI ID (name@ybl) or 8-12 digit UPI number.",
        variant: "error",
      });
      return;
    }

    const cleanedPayerUpi = payerUpiInput.trim() ? normalizeUpiInput(payerUpiInput) : "";
    if (cleanedPayerUpi && !isValidUpiIdentifier(cleanedPayerUpi)) {
      showToast({
        title: "Invalid Payer UPI",
        description: "Enter your valid PhonePe/GPay UPI number (e.g. 9876543210) or UPI ID.",
        variant: "error",
      });
      return;
    }

    const cleanedUtr = utrInput.trim();
    if (!isValidUtr(cleanedUtr)) {
      showToast({
        title: "Invalid UTR / Reference No.",
        description: "Enter the 12-digit UTR / UPI reference shown in PhonePe or Google Pay.",
        variant: "error",
      });
      return;
    }

    setPayingNow(true);
    try {
      const res = await apiFetch<{
        payment: PaymentRecord;
        student: Student;
        log?: WhatsAppLog | null;
      }>(`/api/parent/${encodeURIComponent(token)}/pay`, {
        method: "POST",
        body: JSON.stringify({
          app: payApp.id,
          utr: cleanedUtr,
          payerUpi: cleanedPayerUpi || undefined,
          paymentId: activePayInvoice?.id,
        }),
      });

      setPortalData((prev) => {
        if (!prev) return prev;
        const exists = prev.payments.some((p) => p.id === res.payment.id);
        return {
          ...prev,
          student: res.student,
          payments: exists
            ? prev.payments.map((p) => (p.id === res.payment.id ? res.payment : p))
            : [res.payment, ...prev.payments],
        };
      });
      setUpiPayModalOpen(false);
      setReceiptPayment(res.payment);

      if (res.log?.provider === "meta-cloud" && res.log.status === "Sent") {
        showToast({
          title: `Paid via ${payApp.name}! Receipt sent on WhatsApp`,
          description: `Receipt #${res.payment.receiptNo} automatically sent to +91 ${res.student.parentPhone}.`,
          variant: "whatsapp",
        });
      } else if (res.log?.status === "Failed") {
        showToast({
          title: `Paid via ${payApp.name}, WhatsApp auto-send failed`,
          description:
            res.log.errorDetail ??
            "Use the Send on WhatsApp button in the receipt below.",
          variant: "warning",
        });
      } else {
        showToast({
          title: `Paid via ${payApp.name}!`,
          description: `${formatINR(res.payment.amount)} recorded (${res.payment.transactionRef}). Tap "Send on WhatsApp" in your receipt or enable Meta API for automatic delivery.`,
          variant: "success",
        });
      }
    } catch (err) {
      showToast({
        title: "Could not record UPI payment",
        description: err instanceof Error ? err.message : "Please verify your UTR and try again.",
        variant: "error",
      });
    } finally {
      setPayingNow(false);
    }
  };

  const handleApproveAutoPay = async (e: React.FormEvent) => {
    e.preventDefault();
    const rawHandle = upiInput.trim() || `parent${selectedApp.defaultSuffix}`;
    const handle = normalizeUpiInput(rawHandle);
    if (!isValidUpiIdentifier(handle)) {
      showToast({
        title: "Invalid UPI ID or Number",
        description:
          "Enter a valid PhonePe/GPay UPI ID (e.g. name@ybl) or 8-12 digit UPI number.",
        variant: "error",
      });
      return;
    }

    setProcessing(true);
    try {
      const res = await apiFetch<{
        student: Student;
        mandate: MandateRecord;
      }>(`/api/parent/${encodeURIComponent(token)}/autopay`, {
        method: "POST",
        body: JSON.stringify({ upiHandle: handle, upiApp: selectedApp.name }),
      });

      setPortalData((prev) =>
        prev
          ? {
            ...prev,
            student: res.student,
            mandate: res.mandate,
            switcherStudents: prev.switcherStudents.map((s) =>
              s.id === res.student.id ? { ...s, autoPayStatus: res.student.autoPayStatus } : s
            ),
          }
          : prev
      );
      setAutoPayModalOpen(false);
      showToast({
        title: `${selectedApp.name} AutoPay Approved!`,
        description: `Monthly mandate of ${formatINR(student.monthlyFee)} is now Active for ${student.name}.`,
        variant: "success",
      });
    } catch (err) {
      showToast({
        title: "Could not approve AutoPay",
        description: err instanceof Error ? err.message : "Please check your UPI ID.",
        variant: "error",
      });
    } finally {
      setProcessing(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-100/80 pb-12">
      {/* Top Secure Bar */}
      <div className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-2xl items-center justify-between px-4 py-3">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-teal-700"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Home
          </Link>
          <div className="flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-emerald-700">
            <Lock className="h-3 w-3" />
            Verified Parent Link (No Login)
          </div>
        </div>
      </div>

      {/* Mobile-First Container */}
      <div className="mx-auto mt-5 max-w-2xl space-y-4 px-4">
        {/* Institute & Student Header Card */}
        <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-card">
          <div className="flex items-center gap-3.5 border-b border-slate-100 pb-4">
            {instituteSettings.teacherPhotoUrl ? (
              /* eslint-disable-next-line @next/next/no-img-element */
              <img
                src={instituteSettings.teacherPhotoUrl}
                alt={instituteSettings.teacherName || instituteSettings.instituteName}
                className="h-12 w-12 shrink-0 rounded-2xl border border-slate-200 object-cover shadow-sm"
              />
            ) : (
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-teal-600 text-white shadow-sm">
                <GraduationCap className="h-6 w-6" />
              </div>
            )}
            <div className="min-w-0">
              <h1 className="truncate text-lg font-bold text-navy-900">
                {instituteSettings.instituteName}
              </h1>
              <p className="truncate text-xs text-slate-500">
                {instituteSettings.teacherName ? `${instituteSettings.teacherName} • ` : ""}
                {instituteSettings.instituteCity} • +91 {instituteSettings.phone}
              </p>
            </div>
          </div>

          <div className="mt-4 grid grid-cols-2 gap-4">
            <div>
              <p className="text-xs text-slate-500">Student Name</p>
              <p className="text-base font-bold text-navy-900">{student.name}</p>
              <p className="text-xs text-slate-500">{batch?.name ?? "Tuition Batch"}</p>
            </div>
            <div>
              <p className="text-xs text-slate-500">Parent Name</p>
              <p className="text-base font-bold text-navy-900">{student.parentName}</p>
              <p className="text-xs text-slate-500">+91 {student.parentPhone}</p>
            </div>
          </div>
        </div>

        {/* Tuition Fee & AutoPay Mandate Card */}
        <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-card">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="text-xs font-medium uppercase tracking-wider text-slate-500">
                Current Monthly Tuition Fee
              </p>
              <p className="mt-1 text-3xl font-extrabold text-navy-900 tabular-nums">
                {formatINR(student.monthlyFee)}
              </p>
              <p className="mt-1 text-xs text-slate-500">
                Next Billing Date:{" "}
                <span className="font-semibold text-navy-900">{nextBillingLabel}</span>
              </p>
            </div>
            <div className="text-left sm:text-right">
              <p className="mb-1 text-xs text-slate-500">AutoPay Mandate Status</p>
              <StatusBadge
                label={student.autoPayStatus}
                tone={getAutoPayTone(student.autoPayStatus)}
              />
              {mandate?.upiHandle && (
                <p className="mt-1.5 text-[11px] text-slate-500">{mandate.upiHandle}</p>
              )}
            </div>
          </div>

          {/* Institute PhonePe QR Panel */}
          <div className="mt-4 flex flex-col items-center gap-4 rounded-2xl border border-slate-200/80 bg-slate-50/70 p-4 sm:flex-row sm:justify-between">
            <div className="space-y-1.5 text-center sm:text-left">
              <div className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700">
                <span
                  className={`h-1.5 w-1.5 rounded-full ${liveSynced ? "animate-pulse bg-emerald-500" : "bg-teal-500"
                    }`}
                />
                {instituteSettings.phonepeQrUrl
                  ? "PhonePe QR Ready"
                  : liveSynced
                    ? "Realtime Sync Active"
                    : "UPI Payment Ready"}
              </div>
              <p className="text-sm font-bold text-navy-900">
                Pay {formatINR(payableAmount)} ({payableMonthLabel})
              </p>
              <p className="text-xs text-slate-600">
                {instituteSettings.phonepeQrUrl ? (
                  <>
                    Scan the institute&apos;s <span className="font-semibold">PhonePe QR</span> or pay to{" "}
                    <span className="font-mono font-semibold text-navy-900">{resolvedPayeeUpi}</span>.
                  </>
                ) : (
                  <>
                    Tap PhonePe or Google Pay below to pay{" "}
                    <span className="font-mono font-semibold text-navy-900">{resolvedPayeeUpi}</span>.
                  </>
                )}
              </p>
              <div className="pt-1">
                <button
                  type="button"
                  onClick={() => openPayModal(UPI_APP_OPTIONS[0], latestUnpaidPayment)}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-navy-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-navy-800"
                >
                  <QrCode className="h-3.5 w-3.5" />
                  Enter UTR / Switch UPI App
                </button>
              </div>
            </div>
            {instituteSettings.phonepeQrUrl && (
              <div className="shrink-0">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={instituteSettings.phonepeQrUrl}
                  alt="Institute PhonePe QR code"
                  className="h-36 w-36 rounded-xl border border-slate-200 bg-white object-contain p-1 shadow-soft"
                />
              </div>
            )}
          </div>

          <div className="mt-5 grid gap-3 sm:grid-cols-2">
            <button
              type="button"
              onClick={() => openPayModal(UPI_APP_OPTIONS[0], latestUnpaidPayment)}
              className="flex items-center justify-center gap-2 rounded-xl border border-purple-200 bg-purple-50 px-4 py-3 text-sm font-semibold text-purple-800 shadow-sm transition-colors hover:bg-purple-100"
            >
              <Smartphone className="h-4 w-4" />
              Pay with PhonePe
            </button>

            <button
              type="button"
              onClick={() => openPayModal(UPI_APP_OPTIONS[1], latestUnpaidPayment)}
              className="flex items-center justify-center gap-2 rounded-xl border border-sky-200 bg-sky-50 px-4 py-3 text-sm font-semibold text-sky-800 shadow-sm transition-colors hover:bg-sky-100"
            >
              <Smartphone className="h-4 w-4" />
              Pay with Google Pay
            </button>

            <button
              type="button"
              onClick={() => setAutoPayModalOpen(true)}
              className={`flex items-center justify-center gap-2 rounded-xl px-4 py-3 text-sm font-semibold shadow-sm transition-colors ${student.autoPayStatus === "Active"
                ? "border border-teal-200 bg-teal-50 text-teal-800 hover:bg-teal-100"
                : "bg-teal-600 text-white hover:bg-teal-700"
                }`}
            >
              <IndianRupee className="h-4 w-4" />
              {student.autoPayStatus === "Active" ? "Update UPI AutoPay" : "Approve AutoPay"}
            </button>

            <button
              type="button"
              disabled={!latestPaidPayment}
              onClick={() => latestPaidPayment && setReceiptPayment(latestPaidPayment)}
              className="flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-navy-900 hover:bg-slate-50 disabled:opacity-50"
            >
              <Download className="h-4 w-4 text-teal-600" />
              Download Receipt
            </button>
          </div>

          <p className="mt-3 text-center text-[11px] text-slate-500">
            Institute Settlement UPI:{" "}
            <span className="font-mono font-semibold text-navy-900">{instituteSettings.upiId}</span>
            {instituteSettings.upiNumber ? (
              <>
                {" "}
                • UPI No:{" "}
                <span className="font-mono font-semibold text-navy-900">
                  {instituteSettings.upiNumber}
                </span>
              </>
            ) : null}
            {latestUnpaidPayment ? ` • ${latestUnpaidPayment.billingMonth} fee due` : ""}
          </p>
        </div>

        {/* Attendance History */}
        <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-soft">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3">
            <div className="flex items-center gap-2">
              <CalendarCheck2 className="h-4 w-4 text-teal-600" />
              <div>
                <h2 className="text-base font-bold text-navy-900">Attendance Percentage &amp; History</h2>
                {monthlyStats.firstClassDate && (
                  <p className="text-[11px] text-slate-500">
                    Since 1st class ({formatIndianDate(monthlyStats.firstClassDate)})
                  </p>
                )}
              </div>
            </div>
            <div className="flex items-center gap-2">
              <select
                value={attendanceMonth}
                onChange={(e) => setAttendanceMonth(e.target.value)}
                aria-label="Filter attendance by month"
                className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-semibold text-navy-900 outline-none"
              >
                <option value="all">From 1st Class (All Time)</option>
                {availableMonths.map((key) => (
                  <option key={key} value={key}>
                    {formatMonthLabel(key)}
                  </option>
                ))}
              </select>
              <StatusBadge
                label={
                  monthlyStats.percentage !== null ? `${monthlyStats.percentage}% Present` : "No classes"
                }
                tone={getAttendancePercentageTone(monthlyStats.percentage)}
              />
            </div>
          </div>

          <div className="mt-3 grid grid-cols-4 gap-2 text-center tabular-nums">
            <div className="rounded-xl bg-slate-50 p-2.5">
              <p className="text-[11px] text-slate-500">Total Classes</p>
              <p className="mt-0.5 text-base font-bold text-navy-900">{monthlyStats.total}</p>
            </div>
            <div className="rounded-xl bg-emerald-50/70 p-2.5">
              <p className="text-[11px] text-emerald-700">Attended</p>
              <p className="mt-0.5 text-base font-bold text-emerald-700">{monthlyStats.attended}</p>
            </div>
            <div className="rounded-xl bg-rose-50/70 p-2.5">
              <p className="text-[11px] text-rose-700">Absent</p>
              <p className="mt-0.5 text-base font-bold text-rose-600">{monthlyStats.absent}</p>
            </div>
            <div className="rounded-xl bg-teal-50/70 p-2.5">
              <p className="text-[11px] text-teal-800">Percentage</p>
              <p className="mt-0.5 text-base font-bold text-teal-700">
                {monthlyStats.percentage !== null ? `${monthlyStats.percentage}%` : "—"}
              </p>
            </div>
          </div>

          <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-slate-100">
            <div
              className={`h-full rounded-full transition-all ${getAttendanceBarColor(monthlyStats.percentage)}`}
              style={{ width: `${monthlyStats.percentage ?? 0}%` }}
            />
          </div>

          <div className="mt-3 divide-y divide-slate-100">
            {studentAttendance.length === 0 ? (
              <p className="py-6 text-center text-xs text-slate-500">
                No attendance logs recorded for {formatMonthLabel(attendanceMonth)}.
              </p>
            ) : (
              studentAttendance.slice(0, 15).map((rec) => (
                <div key={rec.id} className="flex items-center justify-between py-2.5 text-sm">
                  <div>
                    <p className="font-semibold text-navy-900">{formatIndianDate(rec.date)}</p>
                    <p className="text-xs text-slate-500">{batch?.name ?? "Class"}</p>
                  </div>
                  <StatusBadge
                    label={rec.status}
                    tone={rec.status === "Present" ? "emerald" : "rose"}
                  />
                </div>
              ))
            )}
          </div>
        </div>

        {/* Recent Payment History */}
        <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-soft">
          <h2 className="border-b border-slate-100 pb-3 text-base font-bold text-navy-900">
            Recent Payment History
          </h2>
          <div className="mt-3 space-y-3">
            {payments.map((pay) => (
              <div
                key={pay.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-100 bg-slate-50/70 p-3.5"
              >
                <div>
                  <p className="text-sm font-semibold text-navy-900">{pay.billingMonth}</p>
                  <p className="text-xs text-slate-500">
                    {pay.method} •{" "}
                    {pay.paymentDate === "-" ? "Not paid yet" : formatIndianDate(pay.paymentDate)}
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <div className="text-right">
                    <p className="text-sm font-bold text-navy-900 tabular-nums">
                      {formatINR(pay.amount)}
                    </p>
                    <StatusBadge label={pay.status} tone={getPaymentTone(pay.status)} />
                  </div>
                  {pay.status === "Paid" ? (
                    <button
                      type="button"
                      onClick={() => setReceiptPayment(pay)}
                      title="Download Receipt"
                      className="rounded-lg border border-slate-200 bg-white p-2 text-teal-700 hover:bg-slate-50"
                    >
                      <Download className="h-4 w-4" />
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => openPayModal(UPI_APP_OPTIONS[0], pay)}
                      className="rounded-lg bg-teal-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-teal-700"
                    >
                      Pay UPI
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Demo Reviewer Student Switcher */}
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white/80 p-4 text-xs text-slate-600">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <span className="font-semibold text-navy-900">Demo Switcher (Preview any student):</span>
            <select
              value={student.slug}
              onChange={(e) => router.push(`/parent/${e.target.value}`)}
              className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-navy-900 outline-none"
            >
              {(portalData?.switcherStudents ?? []).map((s) => (
                <option key={s.id} value={s.slug}>
                  {s.name} — AutoPay: {s.autoPayStatus}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Simulated UPI AutoPay Approval Modal */}
      <Modal
        open={autoPayModalOpen}
        onClose={() => setAutoPayModalOpen(false)}
        title="Approve UPI AutoPay"
        description="Simple one-time setup — fees auto-debit on your monthly billing date."
        size="sm"
      >
        <form onSubmit={handleApproveAutoPay} className="space-y-4">
          <div className="rounded-xl bg-teal-50/80 p-4 text-xs text-teal-900">
            <div className="flex items-center justify-between">
              <span>Payee</span>
              <span className="font-bold">{instituteSettings.instituteName}</span>
            </div>
            <div className="mt-1.5 flex items-center justify-between">
              <span>Monthly AutoPay Limit</span>
              <span className="text-sm font-extrabold tabular-nums">
                {formatINR(student.monthlyFee)} / month
              </span>
            </div>
            <div className="mt-1.5 flex items-center justify-between">
              <span>Billing Schedule</span>
              <span className="font-semibold">
                {formatOrdinalDay(student.billingDate)} of every month
              </span>
            </div>
          </div>

          <div>
            <p className="text-xs font-semibold text-slate-700">1. Choose your UPI App</p>
            <div className="mt-2 grid grid-cols-2 gap-2">
              {UPI_APP_OPTIONS.map((app) => {
                const active = selectedApp.id === app.id;
                return (
                  <button
                    key={app.id}
                    type="button"
                    onClick={() => {
                      setSelectedApp(app);
                      const base = upiInput.split("@")[0] || "parent";
                      setUpiInput(`${base}${app.defaultSuffix}`);
                    }}
                    className={`flex items-center gap-2 rounded-xl border px-3 py-2.5 text-xs font-semibold transition-all ${active
                      ? "border-teal-600 bg-teal-50 text-teal-800"
                      : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                      }`}
                  >
                    <Smartphone className="h-4 w-4 text-teal-600" />
                    {app.name}
                  </button>
                );
              })}
            </div>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {selectedApp.handles.map((suffix) => (
                <button
                  key={suffix}
                  type="button"
                  onClick={() => {
                    const base = upiInput.split("@")[0] || "parent";
                    setUpiInput(`${base}${suffix}`);
                  }}
                  className="rounded-lg border border-slate-200 bg-slate-50 px-2 py-1 text-[11px] font-medium text-slate-600 hover:bg-slate-100"
                >
                  {suffix}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700">
              2. Enter {selectedApp.name} UPI ID or Manual UPI Number
            </label>
            <input
              value={upiInput}
              onChange={(e) => setUpiInput(e.target.value)}
              placeholder={`9876543210 or name${selectedApp.defaultSuffix}`}
              required
              className="mt-1.5 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-teal-500"
            />
            <p className="mt-1 text-[11px] text-slate-500">
              You can enter a full UPI ID or manually type a 10-digit PhonePe / GPay number.
            </p>
          </div>

          <button
            type="submit"
            disabled={processing}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-teal-600 px-4 py-3 text-sm font-semibold text-white shadow-sm hover:bg-teal-700 disabled:opacity-70"
          >
            <CheckCircle2 className="h-4 w-4" />
            {processing ? "Authorizing Mandate..." : `Approve ${formatINR(student.monthlyFee)} AutoPay`}
          </button>

          <p className="flex items-center justify-center gap-1.5 text-[11px] text-slate-400">
            <ShieldCheck className="h-3.5 w-3.5 text-teal-600" />
            Saved to MongoDB Atlas — simulated mandate authorization
          </p>
        </form>
      </Modal>

      {/* PhonePe & Google Pay Direct UPI Payment Modal */}
      <Modal
        open={upiPayModalOpen}
        onClose={() => setUpiPayModalOpen(false)}
        title="Pay Tuition Fee via PhonePe / GPay"
        description={`${student.name} • ${payableMonthLabel}`}
        size="sm"
      >
        <form onSubmit={handleConfirmUpiPayment} className="space-y-4">
          <div className="rounded-xl bg-slate-50 p-4 text-xs text-slate-700">
            <div className="flex items-center justify-between">
              <span>Payee</span>
              <span className="font-bold text-navy-900">{instituteSettings.instituteName}</span>
            </div>
            <div className="mt-1.5 flex items-center justify-between">
              <span>Amount</span>
              <span className="text-base font-extrabold text-teal-700 tabular-nums">
                {formatINR(payableAmount)}
              </span>
            </div>
            <div className="mt-2 flex items-center justify-between gap-2 border-t border-slate-200 pt-2">
              <span className="font-mono text-[11px] font-semibold text-navy-900 truncate">
                {resolvedPayeeUpi}
              </span>
              <button
                type="button"
                onClick={handleCopyUpiId}
                className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-navy-900 hover:bg-slate-100"
              >
                {copiedUpi ? <Check className="h-3 w-3 text-emerald-600" /> : <Copy className="h-3 w-3" />}
                {copiedUpi ? "Copied" : "Copy UPI"}
              </button>
            </div>
          </div>

          {/* Uploaded PhonePe QR Code Section */}
          {instituteSettings.phonepeQrUrl && (
            <div className="rounded-xl border border-slate-200 bg-white p-3.5 text-center">
              <div className="flex items-center justify-center gap-1.5 text-xs font-bold text-navy-900">
                <QrCode className="h-4 w-4 text-purple-700" />
                Scan &amp; Pay with PhonePe / Google Pay
              </div>

              <div className="mt-3 flex justify-center">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={instituteSettings.phonepeQrUrl}
                  alt="Institute PhonePe QR code"
                  className="h-44 w-44 rounded-xl border border-slate-200 bg-white object-contain p-1 shadow-soft"
                />
              </div>
              <p className="mt-2 text-[11px] text-slate-500">
                Scan with PhonePe or Google Pay and pay {formatINR(payableAmount)}.
              </p>
            </div>
          )}

          <div>
            <p className="text-xs font-semibold text-slate-700">Pay To (UPI ID / Manual Number)</p>
            <div className="mt-1.5 flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={() => setPayeeMode("upiId")}
                className={`rounded-lg border px-2.5 py-1 text-[11px] font-semibold transition-colors ${payeeMode === "upiId"
                  ? "border-teal-600 bg-teal-50 text-teal-800"
                  : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                  }`}
              >
                Institute UPI ID
              </button>
              {instituteSettings.upiNumber?.trim() && (
                <button
                  type="button"
                  onClick={() => setPayeeMode("upiNumber")}
                  className={`rounded-lg border px-2.5 py-1 text-[11px] font-semibold transition-colors ${payeeMode === "upiNumber"
                    ? "border-teal-600 bg-teal-50 text-teal-800"
                    : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                    }`}
                >
                  UPI No: {instituteSettings.upiNumber}
                </button>
              )}
              <button
                type="button"
                onClick={() => setPayeeMode("manual")}
                className={`rounded-lg border px-2.5 py-1 text-[11px] font-semibold transition-colors ${payeeMode === "manual"
                  ? "border-teal-600 bg-teal-50 text-teal-800"
                  : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                  }`}
              >
                Enter UPI Number Manually
              </button>
            </div>
            {payeeMode === "manual" && (
              <input
                value={manualPayeeInput}
                onChange={(e) => setManualPayeeInput(e.target.value)}
                placeholder="Enter UPI number (9820145678) or UPI ID (name@ybl)"
                className="mt-2 w-full rounded-xl border border-slate-200 px-3.5 py-2 text-xs font-mono outline-none focus:border-teal-500"
              />
            )}
          </div>

          <div>
            <p className="text-xs font-semibold text-slate-700">1. Select UPI App</p>
            <div className="mt-2 grid grid-cols-2 gap-2">
              {UPI_APP_OPTIONS.slice(0, 2).map((app) => {
                const active = payApp.id === app.id;
                return (
                  <button
                    key={app.id}
                    type="button"
                    onClick={() => setPayApp(app)}
                    className={`flex items-center justify-center gap-2 rounded-xl border px-3 py-2.5 text-xs font-bold transition-all ${active
                      ? app.badgeClass
                      : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                      }`}
                  >
                    <Smartphone className="h-4 w-4" />
                    {app.name}
                  </button>
                );
              })}
            </div>

            <div className="mt-2.5 grid grid-cols-2 gap-2">
              <a
                href={upiLinks.byApp[payApp.id]}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-navy-900 px-3 py-2.5 text-xs font-semibold text-white hover:bg-navy-800"
              >
                Open {payApp.id === "gpay" ? "Google Pay" : payApp.name}
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
              <a
                href={upiLinks.universal}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-xs font-semibold text-navy-900 hover:bg-slate-50"
              >
                Any UPI App
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
            </div>
            <p className="mt-1.5 text-[11px] text-slate-500">
              On mobile, tap to launch {payApp.name} directly with amount pre-filled. On desktop, pay to{" "}
              <span className="font-mono font-semibold">{resolvedPayeeUpi}</span>.
            </p>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700">
              2. Your UPI Number / UPI ID (optional)
            </label>
            <input
              value={payerUpiInput}
              onChange={(e) => setPayerUpiInput(e.target.value)}
              placeholder="e.g. 9876543210 or parent@ybl"
              className="mt-1.5 w-full rounded-xl border border-slate-200 px-3.5 py-2 text-xs font-mono outline-none focus:border-teal-500"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700">
              3. Enter 12-digit UTR / UPI Reference No.
            </label>
            <input
              value={utrInput}
              onChange={(e) => setUtrInput(e.target.value)}
              placeholder="e.g. 435812349012"
              required
              minLength={8}
              maxLength={35}
              className="mt-1.5 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 font-mono text-sm outline-none focus:border-teal-500"
            />
          </div>

          <button
            type="submit"
            disabled={payingNow}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-teal-600 px-4 py-3 text-sm font-semibold text-white shadow-sm hover:bg-teal-700 disabled:opacity-70"
          >
            <CheckCircle2 className="h-4 w-4" />
            {payingNow
              ? "Recording Payment..."
              : `Confirm ${payApp.shortLabel} Payment (${formatINR(payableAmount)})`}
          </button>
        </form>
      </Modal>

      <ReceiptModal
        open={receiptPayment !== null}
        onClose={() => setReceiptPayment(null)}
        payment={receiptPayment}
        student={student}
        batchName={batch?.name}
        settings={instituteSettings}
      />
    </div>
  );
}
