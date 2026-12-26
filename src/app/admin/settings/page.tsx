"use client";

import React, { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { KeyRound, Save, Smartphone } from "lucide-react";
import { getNoAutofillProps } from "@/components/auth/AuthInputs";
import { PhonePeQrUploadBox } from "@/components/ui/PhonePeQrUploadBox";
import { useApp } from "@/context/AppContext";
import { compressImageFile } from "@/lib/imageUpload";
import { isValidUpiIdentifier, isValidUpiNumber, normalizeUpiInput } from "@/lib/upi";
import { AdminPlatformSettings } from "@/types";

export default function AdminPlatformSettingsPage() {
  const { user, adminSettings, updateAdminSettings, updateAdminCredentials, showToast } = useApp();
  const [qrUploading, setQrUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [credEditable, setCredEditable] = useState(false);
  const [savingCreds, setSavingCreds] = useState(false);
  const [newUsername, setNewUsername] = useState("");
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");

  const {
    register,
    handleSubmit,
    reset,
    watch,
    setValue,
    formState: { errors, isDirty },
  } = useForm<AdminPlatformSettings>({
    defaultValues: adminSettings,
  });

  const watchedPlatformName = watch("platformName") ?? adminSettings.platformName;
  const watchedUpiId = watch("platformUpiId") ?? "";
  const watchedQrUrl = watch("platformPhonepeQrUrl") ?? "";

  useEffect(() => {
    reset(adminSettings);
  }, [adminSettings, reset]);

  const handlePlatformQrFile = async (file: File) => {
    if (!file.type.startsWith("image/")) {
      showToast({
        title: "Invalid file",
        description: "Please select or drop a PNG, JPG, or WEBP PhonePe QR image.",
        variant: "error",
      });
      return;
    }
    setQrUploading(true);
    try {
      const compressed = await compressImageFile(file, {
        maxDim: 640,
        mimeType: "image/png",
      });
      if (compressed.length > 900_000) {
        showToast({
          title: "Image too large",
          description: "Please upload a smaller cropped screenshot of your PhonePe QR code.",
          variant: "error",
        });
        return;
      }

      if (!isDirty) {
        setValue("platformPhonepeQrUrl", compressed);
        const ok = await updateAdminSettings({ platformPhonepeQrUrl: compressed });
        if (ok) {
          showToast({
            title: "Owner PhonePe QR uploaded & active!",
            description: "Users in Subscription & Billing can now pay using this QR.",
            variant: "success",
          });
        }
      } else {
        setValue("platformPhonepeQrUrl", compressed, { shouldDirty: true });
        showToast({
          title: "PhonePe QR loaded",
          description: "Click 'Save Platform Settings' to persist your changes.",
          variant: "info",
        });
      }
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

  const handleRemovePlatformQr = async () => {
    if (!isDirty) {
      setValue("platformPhonepeQrUrl", "");
      const ok = await updateAdminSettings({ platformPhonepeQrUrl: "" });
      if (ok) {
        showToast({ title: "Owner PhonePe QR removed", variant: "info" });
      }
    } else {
      setValue("platformPhonepeQrUrl", "", { shouldDirty: true });
    }
  };

  const onSubmit = async (data: AdminPlatformSettings) => {
    setSaving(true);
    try {
      const cleanedUpiId = data.platformUpiId?.trim()
        ? normalizeUpiInput(data.platformUpiId)
        : "";
      const cleanedUpiNumber = data.platformUpiNumber?.trim()
        ? normalizeUpiInput(data.platformUpiNumber)
        : "";
      const ok = await updateAdminSettings({
        ...data,
        platformUpiId: cleanedUpiId,
        platformUpiNumber: cleanedUpiNumber,
        razorpayMandateFeePercent: Number(data.razorpayMandateFeePercent),
        whatsappPerMessageCost: Number(data.whatsappPerMessageCost),
      });
      if (ok) {
        showToast({
          title: "Platform settings saved",
          description: "Your PhonePe QR and platform billing settings are saved to MongoDB.",
          variant: "success",
        });
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-navy-900">Platform Settings</h1>
        <p className="mt-1 text-sm text-slate-500">
          Global SaaS branding, owner PhonePe QR for Subscription &amp; Billing, and gateway fee configurations.
        </p>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
        <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-soft">
          <h2 className="text-base font-bold text-navy-900">General Platform Configuration</h2>
          <div className="mt-4 grid gap-4 sm:grid-cols-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700">Platform Name</label>
              <input
                {...register("platformName")}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-teal-500"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700">Support Email</label>
              <input
                {...register("supportEmail")}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-teal-500"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700">Support Phone</label>
              <input
                {...register("supportPhone")}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-teal-500"
              />
            </div>
          </div>

          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold text-slate-700">
                AutoPay Mandate Gateway Fee (%)
              </label>
              <input
                type="number"
                step="0.1"
                {...register("razorpayMandateFeePercent")}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-teal-500"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700">
                WhatsApp Per-Alert Cost (₹)
              </label>
              <input
                type="number"
                step="0.01"
                {...register("whatsappPerMessageCost")}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-teal-500"
              />
            </div>
          </div>
        </div>

        {/* Owner SaaS Subscription PhonePe QR & UPI Setup */}
        <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-soft space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-bold text-navy-900">
                SaaS Subscription Collection (Your PhonePe QR &amp; UPI)
              </h2>
              <p className="text-xs text-slate-500">
                Shown to users when they upgrade or pay in Dashboard → Subscription &amp; Billing.
              </p>
            </div>
            <span className="inline-flex items-center gap-1 rounded-full bg-purple-50 px-2.5 py-1 text-[11px] font-semibold text-purple-800">
              <Smartphone className="h-3.5 w-3.5" />
              App Owner Checkout
            </span>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold text-slate-700">
                Your PhonePe / UPI ID
              </label>
              <input
                {...register("platformUpiId", {
                  validate: (value) =>
                    !value?.trim() ||
                    isValidUpiIdentifier(value) ||
                    "Enter a valid UPI ID (e.g. name@ybl) or 8-12 digit UPI number",
                })}
                placeholder="e.g. chetan@ybl"
                className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 font-mono text-sm outline-none focus:border-teal-500"
              />
              {errors.platformUpiId && (
                <p className="mt-1 text-xs text-rose-600">{errors.platformUpiId.message}</p>
              )}
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700">
                Your PhonePe Mobile / UPI Number
              </label>
              <input
                {...register("platformUpiNumber", {
                  validate: (value) =>
                    !value?.trim() ||
                    isValidUpiNumber(value) ||
                    "Enter a valid 8-12 digit UPI mobile number",
                })}
                placeholder="e.g. 9820145678"
                inputMode="numeric"
                className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 font-mono text-sm outline-none focus:border-teal-500"
              />
              {errors.platformUpiNumber && (
                <p className="mt-1 text-xs text-rose-600">{errors.platformUpiNumber.message}</p>
              )}
            </div>
          </div>

          <input type="hidden" {...register("platformPhonepeQrUrl")} />

          <PhonePeQrUploadBox
            qrUrl={watchedQrUrl}
            title="Upload Your PhonePe QR Code"
            description="Select, drag & drop, or paste your PhonePe QR image. Users must scan & pay this QR before accessing paid SaaS plans."
            accountLabel={watchedPlatformName || "ShikshaPay SaaS"}
            upiLabel={watchedUpiId || undefined}
            uploading={qrUploading}
            badgeText="Active for Subscriptions"
            onFileSelected={handlePlatformQrFile}
            onRemove={handleRemovePlatformQr}
          />
        </div>

        <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-soft space-y-4">
          <h2 className="text-base font-bold text-navy-900">Operational Toggles</h2>
          <label className="flex items-center justify-between gap-4 rounded-xl border border-slate-100 bg-slate-50/70 p-4">
            <div>
              <p className="text-sm font-semibold text-navy-900">Auto-Approve New Institutes</p>
              <p className="text-xs text-slate-500">
                Allow newly signed-up tutors to start their 14-day trial immediately.
              </p>
            </div>
            <input
              type="checkbox"
              {...register("autoApproveNewInstitutes")}
              className="h-5 w-5 accent-teal-600"
            />
          </label>
          <label className="flex items-center justify-between gap-4 rounded-xl border border-slate-100 bg-slate-50/70 p-4">
            <div>
              <p className="text-sm font-semibold text-navy-900">Maintenance Mode</p>
              <p className="text-xs text-slate-500">
                Pause new teacher signups temporarily during scheduled upgrades.
              </p>
            </div>
            <input
              type="checkbox"
              {...register("maintenanceMode")}
              className="h-5 w-5 accent-teal-600"
            />
          </label>
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 rounded-xl bg-teal-600 px-6 py-3 text-sm font-semibold text-white shadow-sm hover:bg-teal-700 disabled:opacity-70"
          >
            <Save className="h-4 w-4" />
            {saving ? "Saving..." : "Save Platform Settings"}
          </button>
        </div>
      </form>

      {/* Personal App Creator Login Credentials */}
      <form
        autoComplete="off"
        onSubmit={async (e) => {
          e.preventDefault();
          setSavingCreds(true);
          try {
            const ok = await updateAdminCredentials({
              currentPassword,
              newUsername: newUsername.trim() || undefined,
              newPassword: newPassword || undefined,
            });
            if (ok) {
              setCurrentPassword("");
              setNewUsername("");
              setNewPassword("");
              setCredEditable(false);
              showToast({
                title: "App Creator login updated",
                description: "Use your updated credentials on the App Creator Login page.",
                variant: "success",
              });
            }
          } finally {
            setSavingCreds(false);
          }
        }}
        className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-soft space-y-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-bold text-navy-900">App Creator Login Credentials</h2>
            <p className="text-xs text-slate-500">
              Current App Creator username:{" "}
              <span className="font-mono font-semibold text-navy-900">
                {user?.username || "admin"}
              </span>{" "}
              (used on <span className="font-mono">/creator-login</span>)
            </p>
          </div>
          <span className="inline-flex items-center gap-1 rounded-full bg-purple-50 px-2.5 py-1 text-[11px] font-semibold text-purple-800">
            <KeyRound className="h-3.5 w-3.5" />
            Owner Security
          </span>
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          <div>
            <label htmlFor="creator-new-username" className="block text-xs font-semibold text-slate-700">
              New App Creator Username
            </label>
            <input
              id="creator-new-username"
              value={newUsername}
              onChange={(e) => setNewUsername(e.target.value)}
              placeholder="e.g. chetan_owner"
              autoComplete="off"
              {...getNoAutofillProps(credEditable, () => setCredEditable(true))}
              className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-purple-600"
            />
          </div>
          <div>
            <label htmlFor="creator-current-pass" className="block text-xs font-semibold text-slate-700">
              Current Password *
            </label>
            <input
              id="creator-current-pass"
              type="password"
              required
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              placeholder="Enter current password"
              autoComplete="new-password"
              {...getNoAutofillProps(credEditable, () => setCredEditable(true))}
              className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-purple-600"
            />
          </div>
          <div>
            <label htmlFor="creator-new-pass" className="block text-xs font-semibold text-slate-700">
              New Password (Optional)
            </label>
            <input
              id="creator-new-pass"
              type="password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="Min 6 chars (leave blank to keep)"
              autoComplete="new-password"
              {...getNoAutofillProps(credEditable, () => setCredEditable(true))}
              className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-purple-600"
            />
          </div>
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={savingCreds}
            className="inline-flex items-center gap-2 rounded-xl bg-navy-900 px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-navy-800 disabled:opacity-70"
          >
            <KeyRound className="h-4 w-4" />
            {savingCreds ? "Updating..." : "Update App Creator Login"}
          </button>
        </div>
      </form>
    </div>
  );
}
