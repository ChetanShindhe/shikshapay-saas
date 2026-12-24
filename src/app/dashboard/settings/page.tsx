"use client";

import React, { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import {
  Building2,
  CheckCircle2,
  IndianRupee,
  MessageSquare,
  QrCode,
  RefreshCw,
  RotateCcw,
  Save,
  ShieldCheck,
  Smartphone,
  Trash2,
  Upload,
  Users,
} from "lucide-react";
import { NewYearRolloverModal } from "@/components/dashboard/NewYearRolloverModal";
import { QrCodeSvg } from "@/components/ui/QrCodeSvg";
import { useApp } from "@/context/AppContext";
import { getInitials } from "@/lib/format";
import { buildUpiLinks, isValidUpiIdentifier, isValidUpiNumber, normalizeUpiInput } from "@/lib/upi";
import { TeacherSettings } from "@/types";

function compressQrImage(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Could not read image file."));
    reader.onload = () => {
      const dataUrl = typeof reader.result === "string" ? reader.result : "";
      if (!dataUrl) {
        reject(new Error("Empty image file."));
        return;
      }
      const img = new Image();
      img.onerror = () => reject(new Error("Invalid image format."));
      img.onload = () => {
        const maxDim = 640;
        const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
        const width = Math.max(1, Math.round(img.width * scale));
        const height = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement("canvas");
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          resolve(dataUrl);
          return;
        }
        ctx.fillStyle = "#FFFFFF";
        ctx.fillRect(0, 0, width, height);
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL("image/png"));
      };
      img.src = dataUrl;
    };
    reader.readAsDataURL(file);
  });
}

const SECTION_LINKS = [
  { id: "profile", label: "Teacher Profile", icon: Users },
  { id: "institute", label: "Institute Branding", icon: Building2 },
  { id: "notifications", label: "WhatsApp Alerts", icon: MessageSquare },
  { id: "upi", label: "UPI & PhonePe QR", icon: QrCode },
];

export default function SettingsPage() {
  const { settings, updateSettings, showToast } = useApp();
  const [qrUploading, setQrUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [rolloverOpen, setRolloverOpen] = useState(false);

  const activeAcademicYear = settings.academicYear || String(new Date().getFullYear());
  const nextAcademicYear = String((Number(activeAcademicYear) || new Date().getFullYear()) + 1);

  const {
    register,
    handleSubmit,
    reset,
    watch,
    setValue,
    formState: { errors, isDirty },
  } = useForm<TeacherSettings>({
    defaultValues: settings,
  });

  const watchedTeacherName = watch("teacherName") ?? settings.teacherName;
  const watchedInstitute = watch("instituteName") ?? settings.instituteName;
  const watchedCity = watch("instituteCity") ?? settings.instituteCity;
  const watchedUpiId = watch("upiId") ?? settings.upiId;
  const watchedUpiNumber = watch("upiNumber") ?? settings.upiNumber ?? "";
  const watchedQrUrl = watch("phonepeQrUrl") ?? "";
  const absentAlerts = Boolean(watch("autoSendAbsentAlerts"));
  const paymentReceipts = Boolean(watch("autoSendPaymentReceipts"));

  useEffect(() => {
    reset(settings);
  }, [settings, reset]);

  const handleQrUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      showToast({
        title: "Invalid file",
        description: "Please select a PNG, JPG, or WEBP image of your PhonePe QR code.",
        variant: "error",
      });
      return;
    }
    setQrUploading(true);
    try {
      const compressed = await compressQrImage(file);
      if (compressed.length > 900_000) {
        showToast({
          title: "Image too large",
          description: "Please upload a smaller cropped screenshot of your PhonePe QR code.",
          variant: "error",
        });
        return;
      }
      setValue("phonepeQrUrl", compressed, { shouldDirty: true });
      showToast({
        title: "PhonePe QR loaded",
        description: "Click 'Save All Settings' to store it in MongoDB.",
        variant: "info",
      });
    } catch (err) {
      showToast({
        title: "Could not load QR image",
        description: err instanceof Error ? err.message : "Try another image file.",
        variant: "error",
      });
    } finally {
      setQrUploading(false);
    }
  };

  const resolvedPreviewUpi = isValidUpiIdentifier(watchedUpiId)
    ? normalizeUpiInput(watchedUpiId)
    : settings.upiId;

  const previewUpiUri = buildUpiLinks({
    payeeUpiId: resolvedPreviewUpi,
    payeeName: watchedInstitute || "ShikshaPay Tuition",
    amount: 2500,
    note: "Monthly Tuition Fee",
    transactionRef: "PREVIEW-QR",
  }).universal;

  const onSubmit = async (data: TeacherSettings) => {
    setSaving(true);
    try {
      const cleanedUpiId = normalizeUpiInput(data.upiId ?? "");
      const cleanedUpiNumber = data.upiNumber?.trim() ? normalizeUpiInput(data.upiNumber) : "";
      const ok = await updateSettings({
        ...data,
        upiId: cleanedUpiId,
        upiNumber: cleanedUpiNumber,
        sendFeeRemindersDaysBefore: Number(data.sendFeeRemindersDaysBefore),
        defaultBillingDate: Number(data.defaultBillingDate),
        gracePeriodDays: Number(data.gracePeriodDays),
      });
      if (ok) {
        showToast({
          title: "Settings saved",
          description: "Your teacher profile, institute details, and UPI QR preferences are updated.",
          variant: "success",
        });
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
      {/* Page Header + Primary Save Action */}
      <div className="flex flex-col gap-4 rounded-2xl border border-slate-200/80 bg-white p-5 shadow-soft sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-2xl font-bold tracking-tight text-navy-900">Settings</h1>
            {isDirty ? (
              <span className="rounded-full border border-amber-200 bg-amber-50 px-2.5 py-0.5 text-[11px] font-semibold text-amber-800">
                Unsaved changes
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700">
                <CheckCircle2 className="h-3 w-3" />
                Synced with MongoDB
              </span>
            )}
          </div>
          <p className="mt-1 text-sm text-slate-500">
            Configure teacher profile, coaching institute branding, WhatsApp alerts, and UPI QR collection.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {isDirty && (
            <button
              type="button"
              onClick={() => reset(settings)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >
              <RotateCcw className="h-4 w-4" />
              Discard
            </button>
          )}
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 rounded-xl bg-teal-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-teal-700 disabled:opacity-70"
          >
            <Save className="h-4 w-4" />
            {saving ? "Saving..." : "Save All Settings"}
          </button>
        </div>
      </div>

      {/* Main 12-Column Settings Grid */}
      <div className="grid gap-6 lg:grid-cols-12 lg:items-start">
        {/* Left Sidebar Summary & Section Nav */}
        <aside className="space-y-4 lg:sticky lg:top-24 lg:col-span-4">
          <div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-soft">
            <div className="bg-navy-900 px-5 py-5 text-white">
              <div className="flex items-center gap-3.5">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-teal-600 text-base font-bold text-white shadow-sm">
                  {getInitials(watchedTeacherName || "SP")}
                </div>
                <div className="min-w-0">
                  <p className="truncate text-base font-bold">{watchedTeacherName || "Teacher"}</p>
                  <p className="truncate text-xs text-slate-300">{watchedInstitute || "Institute"}</p>
                  <p className="truncate text-[11px] text-teal-300">{watchedCity || "India"}</p>
                </div>
              </div>
            </div>

            <div className="space-y-3 p-4 text-xs">
              <div className="rounded-xl border border-slate-100 bg-slate-50/80 p-3">
                <p className="text-[11px] font-medium text-slate-500">Active Settlement UPI</p>
                <p className="mt-0.5 truncate font-mono font-bold text-navy-900">
                  {resolvedPreviewUpi}
                </p>
                {watchedUpiNumber.trim() && (
                  <p className="mt-0.5 font-mono text-[11px] text-slate-600">
                    PhonePe / GPay No: {watchedUpiNumber}
                  </p>
                )}
              </div>

              <div className="grid grid-cols-2 gap-2 text-[11px]">
                <div className="rounded-xl border border-slate-100 bg-slate-50/80 px-3 py-2">
                  <span className="text-slate-500">Batch Year</span>
                  <p className="font-bold text-teal-700">{activeAcademicYear}</p>
                </div>
                <div className="rounded-xl border border-slate-100 bg-slate-50/80 px-3 py-2">
                  <span className="text-slate-500">Absent Alerts</span>
                  <p className={`font-bold ${absentAlerts ? "text-emerald-700" : "text-slate-500"}`}>
                    {absentAlerts ? "Enabled" : "Paused"}
                  </p>
                </div>
                <div className="col-span-2 rounded-xl border border-slate-100 bg-slate-50/80 px-3 py-2">
                  <span className="text-slate-500">Fee Receipts</span>
                  <p className={`font-bold ${paymentReceipts ? "text-emerald-700" : "text-slate-500"}`}>
                    {paymentReceipts ? "Auto-Send" : "Manual"}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setRolloverOpen(true)}
                className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-teal-200 bg-teal-50 px-3 py-2 text-xs font-semibold text-teal-800 hover:bg-teal-100"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                Start {nextAcademicYear} Batch (Refresh App)
              </button>
            </div>
          </div>

          <nav
            aria-label="Settings sections"
            className="hidden rounded-2xl border border-slate-200/80 bg-white p-2 shadow-soft lg:block"
          >
            {SECTION_LINKS.map((item) => {
              const Icon = item.icon;
              return (
                <a
                  key={item.id}
                  href={`#${item.id}`}
                  className="flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium text-slate-600 transition-colors hover:bg-teal-50 hover:text-teal-700"
                >
                  <Icon className="h-4 w-4 text-teal-600" />
                  <span>{item.label}</span>
                </a>
              );
            })}
          </nav>
        </aside>

        {/* Right Form Sections */}
        <div className="space-y-6 lg:col-span-8">
          {/* 1. Teacher Profile & Contact */}
          <section
            id="profile"
            className="scroll-mt-24 rounded-2xl border border-slate-200/80 bg-white p-6 shadow-soft"
          >
            <div className="flex items-center gap-3 border-b border-slate-100 pb-4">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-teal-50 text-teal-600">
                <Users className="h-5 w-5" />
              </div>
              <div>
                <h2 className="text-base font-bold text-navy-900">
                  Teacher Profile &amp; Contact Information
                </h2>
                <p className="text-xs text-slate-500">
                  Shown in the workspace header and parent communication templates.
                </p>
              </div>
            </div>

            <div className="mt-5 grid gap-4 sm:grid-cols-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700">Teacher Name *</label>
                <input
                  {...register("teacherName", { required: "Teacher name is required" })}
                  className="mt-1.5 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-teal-500 focus:ring-2 focus:ring-teal-500/20"
                />
                {errors.teacherName && (
                  <p className="mt-1 text-xs text-rose-600">{errors.teacherName.message}</p>
                )}
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700">Email Address *</label>
                <input
                  type="email"
                  {...register("email", { required: "Email is required" })}
                  className="mt-1.5 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-teal-500 focus:ring-2 focus:ring-teal-500/20"
                />
                {errors.email && (
                  <p className="mt-1 text-xs text-rose-600">{errors.email.message}</p>
                )}
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700">Mobile Number *</label>
                <input
                  {...register("phone", { required: "Mobile number is required" })}
                  className="mt-1.5 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-teal-500 focus:ring-2 focus:ring-teal-500/20"
                />
                {errors.phone && (
                  <p className="mt-1 text-xs text-rose-600">{errors.phone.message}</p>
                )}
              </div>
            </div>
          </section>

          {/* 2. Institute Details */}
          <section
            id="institute"
            className="scroll-mt-24 rounded-2xl border border-slate-200/80 bg-white p-6 shadow-soft"
          >
            <div className="flex items-center gap-3 border-b border-slate-100 pb-4">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-sky-50 text-sky-600">
                <Building2 className="h-5 w-5" />
              </div>
              <div>
                <h2 className="text-base font-bold text-navy-900">Institute Branding</h2>
                <p className="text-xs text-slate-500">
                  Displayed on the Parent Portal header and downloadable tuition fee receipts.
                </p>
              </div>
            </div>

            <div className="mt-5 grid gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-semibold text-slate-700">Institute Name *</label>
                <input
                  {...register("instituteName", { required: "Institute name is required" })}
                  className="mt-1.5 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-teal-500 focus:ring-2 focus:ring-teal-500/20"
                />
                {errors.instituteName && (
                  <p className="mt-1 text-xs text-rose-600">{errors.instituteName.message}</p>
                )}
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700">City &amp; State</label>
                <input
                  {...register("instituteCity")}
                  className="mt-1.5 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-teal-500 focus:ring-2 focus:ring-teal-500/20"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-slate-700">
                  Address (shown on receipts)
                </label>
                <input
                  {...register("instituteAddress")}
                  className="mt-1.5 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-teal-500 focus:ring-2 focus:ring-teal-500/20"
                />
              </div>
            </div>
          </section>

          {/* 3. Notification Preferences */}
          <section
            id="notifications"
            className="scroll-mt-24 rounded-2xl border border-slate-200/80 bg-white p-6 shadow-soft"
          >
            <div className="flex items-center gap-3 border-b border-slate-100 pb-4">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
                <MessageSquare className="h-5 w-5" />
              </div>
              <div>
                <h2 className="text-base font-bold text-navy-900">WhatsApp Alert Preferences</h2>
                <p className="text-xs text-slate-500">
                  Control automated WhatsApp triggers for attendance and fee confirmations.
                </p>
              </div>
            </div>

            <div className="mt-5 space-y-3">
              <div className="flex items-center justify-between gap-4 rounded-xl border border-slate-200/70 bg-slate-50/70 p-4">
                <div>
                  <p className="text-sm font-semibold text-navy-900">
                    Auto-send WhatsApp Absence Alerts
                  </p>
                  <p className="mt-0.5 text-xs text-slate-500">
                    Notify parents immediately when a student is marked Absent during roll call.
                  </p>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={absentAlerts}
                  aria-label="Toggle auto-send WhatsApp absence alerts"
                  onClick={() =>
                    setValue("autoSendAbsentAlerts", !absentAlerts, { shouldDirty: true })
                  }
                  className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full transition-colors ${
                    absentAlerts ? "bg-teal-600" : "bg-slate-300"
                  }`}
                >
                  <span
                    className={`inline-block h-5 w-5 transform rounded-full bg-white shadow-sm transition-transform ${
                      absentAlerts ? "translate-x-5" : "translate-x-0.5"
                    }`}
                  />
                </button>
              </div>

              <div className="flex items-center justify-between gap-4 rounded-xl border border-slate-200/70 bg-slate-50/70 p-4">
                <div>
                  <p className="text-sm font-semibold text-navy-900">
                    Auto-send Payment Confirmation Receipts
                  </p>
                  <p className="mt-0.5 text-xs text-slate-500">
                    Send WhatsApp confirmation with digital receipt number after fee payment.
                  </p>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={paymentReceipts}
                  aria-label="Toggle auto-send payment confirmation receipts"
                  onClick={() =>
                    setValue("autoSendPaymentReceipts", !paymentReceipts, { shouldDirty: true })
                  }
                  className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full transition-colors ${
                    paymentReceipts ? "bg-teal-600" : "bg-slate-300"
                  }`}
                >
                  <span
                    className={`inline-block h-5 w-5 transform rounded-full bg-white shadow-sm transition-transform ${
                      paymentReceipts ? "translate-x-5" : "translate-x-0.5"
                    }`}
                  />
                </button>
              </div>
            </div>
          </section>

          {/* 4. Fee Collection, UPI & PhonePe QR */}
          <section
            id="upi"
            className="scroll-mt-24 rounded-2xl border border-slate-200/80 bg-white p-6 shadow-soft"
          >
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-purple-50 text-purple-700">
                  <IndianRupee className="h-5 w-5" />
                </div>
                <div>
                  <h2 className="text-base font-bold text-navy-900">
                    UPI Collection, Billing &amp; PhonePe QR
                  </h2>
                  <p className="text-xs text-slate-500">
                    Configure where parents pay via PhonePe, Google Pay, and live dynamic QR codes.
                  </p>
                </div>
              </div>
              <span className="inline-flex items-center gap-1 rounded-full bg-purple-50 px-2.5 py-1 text-[11px] font-semibold text-purple-800">
                <Smartphone className="h-3.5 w-3.5" />
                PhonePe &amp; GPay Ready
              </span>
            </div>

            <div className="mt-5 grid gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  Settlement UPI ID (or UPI Number) *
                </label>
                <input
                  {...register("upiId", {
                    required: "UPI ID or UPI number is required",
                    validate: (value) =>
                      isValidUpiIdentifier(value) ||
                      "Enter a valid UPI ID (e.g. name@ybl) or 8-12 digit UPI number",
                  })}
                  placeholder="institute@ybl, institute@okicici, or 9820145678"
                  className="mt-1.5 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 font-mono text-sm outline-none focus:border-teal-500 focus:ring-2 focus:ring-teal-500/20"
                />
                {errors.upiId ? (
                  <p className="mt-1 text-xs text-rose-600">{errors.upiId.message}</p>
                ) : (
                  <p className="mt-1 text-[11px] text-slate-500">
                    Accepts a UPI ID (e.g. name@ybl) or a manual 10-digit UPI number.
                  </p>
                )}
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  Manual UPI / Mobile Number (PhonePe / GPay)
                </label>
                <input
                  {...register("upiNumber", {
                    validate: (value) =>
                      !value?.trim() ||
                      isValidUpiNumber(value) ||
                      "Enter a valid 8-12 digit PhonePe / GPay mobile or UPI number",
                  })}
                  placeholder="e.g. 9820145678"
                  inputMode="numeric"
                  className="mt-1.5 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 font-mono text-sm outline-none focus:border-teal-500 focus:ring-2 focus:ring-teal-500/20"
                />
                {errors.upiNumber ? (
                  <p className="mt-1 text-xs text-rose-600">{errors.upiNumber.message}</p>
                ) : (
                  <p className="mt-1 text-[11px] text-slate-500">
                    Optional PhonePe / GPay mobile number shown to parents for manual transfer.
                  </p>
                )}
              </div>
            </div>

            <div className="mt-4 grid gap-4 sm:grid-cols-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700">Receipt Prefix</label>
                <input
                  {...register("receiptPrefix")}
                  className="mt-1.5 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-teal-500 focus:ring-2 focus:ring-teal-500/20"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  Default Billing Date (1–28)
                </label>
                <input
                  type="number"
                  min={1}
                  max={28}
                  {...register("defaultBillingDate")}
                  className="mt-1.5 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-teal-500 focus:ring-2 focus:ring-teal-500/20"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  Reminder Days Before Due
                </label>
                <input
                  type="number"
                  min={1}
                  max={10}
                  {...register("sendFeeRemindersDaysBefore")}
                  className="mt-1.5 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-teal-500 focus:ring-2 focus:ring-teal-500/20"
                />
              </div>
            </div>

            <input type="hidden" {...register("phonepeQrUrl")} />

            {/* PhonePe QR Studio: Upload Dropzone + Live Dynamic QR Card */}
            <div className="mt-6 grid gap-5 sm:grid-cols-2">
              <div className="flex flex-col justify-between rounded-2xl border border-dashed border-purple-200 bg-purple-50/30 p-5">
                <div>
                  <div className="flex items-center gap-2">
                    <QrCode className="h-4 w-4 text-purple-700" />
                    <p className="text-xs font-bold text-navy-900">
                      PhonePe Business QR Sticker (Optional)
                    </p>
                  </div>
                  <p className="mt-1 text-[11px] leading-relaxed text-slate-600">
                    Upload your printed PhonePe / GPay QR image so parents can choose it in the Parent Portal.
                  </p>
                </div>

                {watchedQrUrl ? (
                  <div className="mt-4 flex flex-col items-center gap-3">
                    <div className="rounded-xl border border-slate-200 bg-white p-2 shadow-soft">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={watchedQrUrl}
                        alt="Uploaded PhonePe QR preview"
                        className="h-36 w-36 rounded-lg object-contain"
                      />
                    </div>
                    <div className="flex flex-wrap justify-center gap-2">
                      <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-purple-200 bg-white px-3 py-1.5 text-xs font-semibold text-purple-800 hover:bg-purple-50">
                        <Upload className="h-3.5 w-3.5" />
                        {qrUploading ? "Processing..." : "Replace"}
                        <input
                          type="file"
                          accept="image/png,image/jpeg,image/webp"
                          onChange={handleQrUpload}
                          disabled={qrUploading}
                          className="sr-only"
                        />
                      </label>
                      <button
                        type="button"
                        onClick={() => setValue("phonepeQrUrl", "", { shouldDirty: true })}
                        className="inline-flex items-center gap-1 rounded-xl border border-rose-200 bg-white px-3 py-1.5 text-xs font-semibold text-rose-600 hover:bg-rose-50"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        Remove
                      </button>
                    </div>
                  </div>
                ) : (
                  <label className="mt-4 flex flex-1 cursor-pointer flex-col items-center justify-center rounded-xl border border-purple-200/80 bg-white p-5 text-center transition-colors hover:border-purple-400 hover:bg-purple-50/40">
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-purple-100 text-purple-700">
                      <Upload className="h-5 w-5" />
                    </div>
                    <p className="mt-2.5 text-xs font-semibold text-navy-900">
                      {qrUploading ? "Optimizing QR image..." : "Click to upload PhonePe QR image"}
                    </p>
                    <p className="mt-0.5 text-[11px] text-slate-500">PNG, JPG, or WEBP</p>
                    <input
                      type="file"
                      accept="image/png,image/jpeg,image/webp"
                      onChange={handleQrUpload}
                      disabled={qrUploading}
                      className="sr-only"
                    />
                  </label>
                )}
              </div>

              <div className="flex flex-col items-center justify-between rounded-2xl border border-slate-200 bg-slate-50/80 p-5 text-center">
                <div>
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-emerald-700">
                    <ShieldCheck className="h-3 w-3" />
                    Live Dynamic Preview
                  </span>
                  <p className="mt-1.5 text-xs font-bold text-navy-900">
                    {watchedInstitute || "ShikshaPay Tuition"}
                  </p>
                  <p className="truncate font-mono text-[11px] text-slate-500">
                    {resolvedPreviewUpi}
                  </p>
                </div>

                <div className="my-3">
                  <QrCodeSvg value={previewUpiUri} size={144} label="Dynamic PhonePe UPI QR Preview" />
                </div>

                <p className="text-[11px] text-slate-500">
                  Sample ₹2,500 QR • Auto-fills exact fee amount in PhonePe &amp; Google Pay
                </p>
              </div>
            </div>
          </section>

          {/* Bottom Save Bar */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200/80 bg-white px-5 py-4 shadow-soft">
            <p className="text-xs text-slate-500">
              Changes apply immediately to receipts, WhatsApp templates, and Parent Portal UPI links.
            </p>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 rounded-xl bg-teal-600 px-6 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-teal-700 disabled:opacity-70"
            >
              <Save className="h-4 w-4" />
              {saving ? "Saving..." : "Save All Settings"}
            </button>
          </div>
        </div>
      </div>

      <NewYearRolloverModal open={rolloverOpen} onClose={() => setRolloverOpen(false)} />
    </form>
  );
}
