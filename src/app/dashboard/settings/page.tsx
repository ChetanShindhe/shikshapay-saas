"use client";

import React, { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import {
  Building2,
  Camera,
  CheckCircle2,
  IndianRupee,
  MessageSquare,
  QrCode,
  RefreshCw,
  RotateCcw,
  Save,
  Smartphone,
  Trash2,
  Users,
} from "lucide-react";
import { NewYearRolloverModal } from "@/components/dashboard/NewYearRolloverModal";
import { PhonePeQrUploadBox } from "@/components/ui/PhonePeQrUploadBox";
import { useApp } from "@/context/AppContext";
import { getInitials } from "@/lib/format";
import { compressImageFile } from "@/lib/imageUpload";
import { isValidUpiIdentifier, isValidUpiNumber, normalizeUpiInput } from "@/lib/upi";
import { TeacherSettings } from "@/types";

const SECTION_LINKS = [
  { id: "profile", label: "Teacher Profile", icon: Users },
  { id: "institute", label: "Institute Branding", icon: Building2 },
  { id: "notifications", label: "WhatsApp Alerts", icon: MessageSquare },
  { id: "upi", label: "UPI & PhonePe QR", icon: QrCode },
];

export default function SettingsPage() {
  const { settings, updateSettings, showToast } = useApp();
  const [photoUploading, setPhotoUploading] = useState(false);
  const [isDraggingPhoto, setIsDraggingPhoto] = useState(false);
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
  const watchedTeacherPhotoUrl = watch("teacherPhotoUrl") ?? "";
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

  const uploadSettingsImage = async ({
    file,
    field,
    label,
    maxDim,
    mimeType,
    quality,
    maxBytes,
    setBusy,
    savedDescription,
  }: {
    file: File;
    field: "teacherPhotoUrl" | "phonepeQrUrl";
    label: string;
    maxDim: number;
    mimeType: "image/png" | "image/jpeg";
    quality?: number;
    maxBytes: number;
    setBusy: (busy: boolean) => void;
    savedDescription: string;
  }) => {
    if (!file.type.startsWith("image/")) {
      showToast({
        title: "Invalid file",
        description: `Please select or drop a PNG, JPG, or WEBP ${label} image.`,
        variant: "error",
      });
      return;
    }
    setBusy(true);
    try {
      const compressed = await compressImageFile(file, { maxDim, mimeType, quality });
      if (compressed.length > maxBytes) {
        showToast({
          title: "Image too large",
          description: `Please upload a smaller ${label} image.`,
          variant: "error",
        });
        return;
      }

      if (!isDirty) {
        setValue(field, compressed);
        const ok = await updateSettings({ [field]: compressed });
        if (ok) {
          showToast({
            title: `${label} uploaded & saved!`,
            description: savedDescription,
            variant: "success",
          });
        }
      } else {
        setValue(field, compressed, { shouldDirty: true });
        showToast({
          title: `${label} loaded`,
          description: "Click 'Save All Settings' to save your changes.",
          variant: "info",
        });
      }
    } catch (err) {
      showToast({
        title: `Could not load ${label}`,
        description: err instanceof Error ? err.message : "Try another image file.",
        variant: "error",
      });
    } finally {
      setBusy(false);
    }
  };

  const removeSettingsImage = async (field: "teacherPhotoUrl" | "phonepeQrUrl", label: string) => {
    if (!isDirty) {
      setValue(field, "");
      const ok = await updateSettings({ [field]: "" });
      if (ok) {
        showToast({
          title: `${label} removed`,
          description: `Removed ${label.toLowerCase()} from settings.`,
          variant: "info",
        });
      }
    } else {
      setValue(field, "", { shouldDirty: true });
    }
  };

  const processTeacherPhoto = (file: File) =>
    uploadSettingsImage({
      file,
      field: "teacherPhotoUrl",
      label: "Professor photo",
      maxDim: 320,
      mimeType: "image/jpeg",
      quality: 0.85,
      maxBytes: 450_000,
      setBusy: setPhotoUploading,
      savedDescription: "Your profile photo is saved and visible across your workspace.",
    });

  const processQrFile = (file: File) =>
    uploadSettingsImage({
      file,
      field: "phonepeQrUrl",
      label: "PhonePe QR",
      maxDim: 640,
      mimeType: "image/png",
      maxBytes: 900_000,
      setBusy: setQrUploading,
      savedDescription: "Your PhonePe QR code is saved and active for parents.",
    });

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    await processTeacherPhoto(file);
  };

  const handlePhotoDrop = async (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDraggingPhoto(false);
    const file = e.dataTransfer.files?.[0];
    if (!file) return;
    await processTeacherPhoto(file);
  };

  const handleRemoveQr = () => removeSettingsImage("phonepeQrUrl", "PhonePe QR");

  const resolvedPreviewUpi = isValidUpiIdentifier(watchedUpiId)
    ? normalizeUpiInput(watchedUpiId)
    : settings.upiId;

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

      <div className="grid gap-6 lg:grid-cols-12 lg:items-start">
        <aside className="space-y-4 lg:sticky lg:top-24 lg:col-span-4">
          <div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-soft">
            <div className="bg-navy-900 px-5 py-5 text-white">
              <div className="flex items-center gap-3.5">
                {watchedTeacherPhotoUrl ? (
                  <img
                    src={watchedTeacherPhotoUrl}
                    alt={watchedTeacherName || "Professor profile"}
                    className="h-12 w-12 shrink-0 rounded-2xl border border-white/20 object-cover shadow-sm"
                  />
                ) : (
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-teal-600 text-base font-bold text-white shadow-sm">
                    {getInitials(watchedTeacherName || "SP")}
                  </div>
                )}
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

        <div className="space-y-6 lg:col-span-8">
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

            <input type="hidden" {...register("teacherPhotoUrl")} />

            <div
              onDragEnter={(e) => {
                e.preventDefault();
                e.stopPropagation();
                setIsDraggingPhoto(true);
              }}
              onDragOver={(e) => {
                e.preventDefault();
                e.stopPropagation();
                setIsDraggingPhoto(true);
              }}
              onDragLeave={(e) => {
                e.preventDefault();
                e.stopPropagation();
                setIsDraggingPhoto(false);
              }}
              onDrop={handlePhotoDrop}
              className={`mt-5 flex flex-col items-center gap-4 rounded-2xl border border-dashed p-4 transition-colors sm:flex-row sm:justify-between ${
                isDraggingPhoto
                  ? "border-teal-500 bg-teal-50"
                  : "border-slate-200 bg-slate-50/70"
              }`}
            >
              <div className="flex items-center gap-4">
                {watchedTeacherPhotoUrl ? (
                  <img
                    src={watchedTeacherPhotoUrl}
                    alt={watchedTeacherName || "Professor"}
                    className="h-16 w-16 shrink-0 rounded-2xl border border-slate-200 bg-white object-cover shadow-soft"
                  />
                ) : (
                  <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-teal-600 text-lg font-bold text-white shadow-soft">
                    {getInitials(watchedTeacherName || "SP")}
                  </div>
                )}
                <div>
                  <p className="text-sm font-bold text-navy-900">Professor Profile Photo</p>
                  <p className="mt-0.5 text-xs text-slate-500">
                    {isDraggingPhoto
                      ? "Drop your photo here"
                      : "Upload or drag & drop a photo (PNG, JPG, WEBP) to display in dashboard & Parent Portal."}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-teal-200 bg-white px-3.5 py-2 text-xs font-semibold text-teal-700 hover:bg-teal-50">
                  <Camera className="h-3.5 w-3.5" />
                  {photoUploading
                    ? "Uploading..."
                    : watchedTeacherPhotoUrl
                      ? "Change Photo"
                      : "Upload Photo"}
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    onChange={handlePhotoUpload}
                    disabled={photoUploading}
                    className="sr-only"
                  />
                </label>
                {watchedTeacherPhotoUrl && (
                  <button
                    type="button"
                    onClick={() => removeSettingsImage("teacherPhotoUrl", "Professor photo")}
                    className="inline-flex items-center gap-1 rounded-xl border border-rose-200 bg-white px-3 py-2 text-xs font-semibold text-rose-600 hover:bg-rose-50"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Remove
                  </button>
                )}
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
              <div className="sm:col-span-2 grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-semibold text-slate-700">
                    Address (shown on receipts)
                  </label>
                  <input
                    {...register("instituteAddress")}
                    className="mt-1.5 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-teal-500 focus:ring-2 focus:ring-teal-500/20"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700">
                    College Code (Optional — links to Principal Portal)
                  </label>
                  <input
                    {...register("collegeCode")}
                    placeholder="e.g. COL-4821"
                    className="mt-1.5 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 font-mono text-sm uppercase outline-none focus:border-teal-500 focus:ring-2 focus:ring-teal-500/20"
                  />
                </div>
              </div>
            </div>
          </section>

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
                    Configure your UPI ID, billing defaults, and uploaded PhonePe QR code.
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

            <div className="mt-6">
              <PhonePeQrUploadBox
                qrUrl={watchedQrUrl}
                title="PhonePe Business QR Code Upload"
                description="Select, drag & drop, or paste (Ctrl+V) your PhonePe / GPay QR image. Once uploaded, it is automatically selected for all parent payments."
                accountLabel={watchedInstitute || "ShikshaPay Tuition"}
                upiLabel={resolvedPreviewUpi}
                uploading={qrUploading}
                badgeText="Auto-Selected for Parents"
                onFileSelected={processQrFile}
                onRemove={handleRemoveQr}
              />
            </div>
          </section>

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
