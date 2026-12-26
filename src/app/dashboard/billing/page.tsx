"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  CreditCard,
  LogIn,
  QrCode,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { Modal } from "@/components/ui/Modal";
import { PhonePeQrUploadBox } from "@/components/ui/PhonePeQrUploadBox";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { useApp } from "@/context/AppContext";
import { formatIndianDate, formatINR } from "@/lib/format";
import { compressImageFile } from "@/lib/imageUpload";
import { isValidUtr } from "@/lib/upi";
import { PlanId, SubscriptionPlan } from "@/types";

export default function SubscriptionBillingPage() {
  const {
    user,
    plans,
    subscription,
    students,
    adminSettings,
    upgradeSubscription,
    toggleSubscriptionStatus,
    updateAdminSettings,
    showToast,
  } = useApp();

  const [upgradeOpen, setUpgradeOpen] = useState(false);
  const [manageOpen, setManageOpen] = useState(false);

  // Paid plan QR checkout modal state
  const [checkoutPlan, setCheckoutPlan] = useState<SubscriptionPlan | null>(null);
  const [utrInput, setUtrInput] = useState("");
  const [submittingPayment, setSubmittingPayment] = useState(false);

  // App creator QR upload state (visible only to admin role)
  const [ownerQrUploading, setOwnerQrUploading] = useState(false);

  const isOwner = user?.role === "admin";
  const currentPlan = plans.find((p) => p.id === subscription.planId) ?? plans[2] ?? plans[0];
  const studentLimit = Math.max(1, currentPlan?.studentLimit ?? 1);
  const whatsappLimit = Math.max(1, currentPlan?.whatsappLimit ?? 1);
  const studentPct = Math.min(100, Math.round((students.length / studentLimit) * 100));
  const waPct = Math.min(
    100,
    Math.round((subscription.whatsappUsedThisMonth / whatsappLimit) * 100)
  );

  const ownerQrUrl = adminSettings.platformPhonepeQrUrl?.trim() || "";

  const handlePlanAction = async (plan: SubscriptionPlan) => {
    if (plan.price === 0) {
      const ok = await upgradeSubscription(plan.id);
      if (ok) {
        showToast({
          title: "Plan updated",
          description: `Switched to ${plan.name}.`,
          variant: "success",
        });
        setUpgradeOpen(false);
      }
      return;
    }

    setUpgradeOpen(false);
    setCheckoutPlan(plan);
    setUtrInput("");
  };

  const handleConfirmPlanPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!checkoutPlan) return;

    if (!ownerQrUrl) {
      showToast({
        title: "QR code not uploaded yet",
        description: "Ask the App Creator (Super Admin) to upload the QR code first.",
        variant: "error",
      });
      return;
    }

    const cleanedUtr = utrInput.trim();
    if (!isValidUtr(cleanedUtr)) {
      showToast({
        title: "Invalid UTR / Reference No.",
        description: "Enter the 12-digit UTR / UPI reference shown in your payment app.",
        variant: "error",
      });
      return;
    }

    setSubmittingPayment(true);
    try {
      const ok = await upgradeSubscription(checkoutPlan.id as PlanId, {
        utr: cleanedUtr,
        paymentMethod: "PhonePe QR",
      });
      if (ok) {
        showToast({
          title: `${checkoutPlan.name} Unlocked & Active!`,
          description: `Payment of ${formatINR(checkoutPlan.price)} verified (${cleanedUtr}). You now have full access.`,
          variant: "success",
        });
        setCheckoutPlan(null);
      }
    } finally {
      setSubmittingPayment(false);
    }
  };

  const handleOwnerQrFile = async (file: File) => {
    if (!file.type.startsWith("image/")) {
      showToast({
        title: "Invalid file",
        description: "Please select or drop a PNG, JPG, or WEBP QR image.",
        variant: "error",
      });
      return;
    }
    setOwnerQrUploading(true);
    try {
      const compressed = await compressImageFile(file, {
        maxDim: 640,
        mimeType: "image/png",
      });
      if (compressed.length > 900_000) {
        showToast({
          title: "Image too large",
          description: "Please upload a smaller cropped screenshot of your QR code.",
          variant: "error",
        });
        return;
      }
      const ok = await updateAdminSettings({ platformPhonepeQrUrl: compressed });
      if (ok) {
        showToast({
          title: "App Creator QR Code is Live!",
          description: "Users paying for plans in Subscription & Billing will now see only this QR code.",
          variant: "success",
        });
      }
    } catch (err) {
      showToast({
        title: "Could not upload QR code",
        description: err instanceof Error ? err.message : "Try another image file.",
        variant: "error",
      });
    } finally {
      setOwnerQrUploading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-navy-900">Subscription &amp; Billing</h1>
        <p className="mt-1 text-sm text-slate-500">
          Scan the App Creator&apos;s QR code to pay and unlock your ShikshaPay SaaS plan.
        </p>
      </div>

      {/* App Creator QR Upload Panel (only visible when signed in as App Creator / Super Admin) */}
      {isOwner && (
        <div className="rounded-2xl border border-purple-200 bg-white p-6 shadow-card space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-4">
            <div>
              <span className="inline-flex items-center gap-1 rounded-full bg-purple-50 px-2.5 py-0.5 text-[11px] font-bold text-purple-800">
                App Creator Only
              </span>
              <h2 className="mt-1 text-lg font-bold text-navy-900">
                Upload Your Payment QR Code
              </h2>
              <p className="text-xs text-slate-500">
                Once you upload your QR code here, users clicking paid plans will see ONLY this QR code to pay and unlock access.
              </p>
            </div>
          </div>

          <PhonePeQrUploadBox
            qrUrl={ownerQrUrl}
            title="App Creator QR Code Upload"
            description="Select, drag & drop, or paste (Ctrl+V) your PhonePe / GPay QR code image."
            accountLabel={adminSettings.platformName || "ShikshaPay SaaS"}
            uploading={ownerQrUploading}
            badgeText="Live for All Users"
            onFileSelected={handleOwnerQrFile}
            onRemove={async () => {
              const ok = await updateAdminSettings({ platformPhonepeQrUrl: "" });
              if (ok) showToast({ title: "QR code removed", variant: "info" });
            }}
          />
        </div>
      )}

      {/* Current Subscription Card */}
      <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-card">
        <div className="flex flex-col gap-4 border-b border-slate-100 pb-6 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="flex items-center gap-2.5">
              <span className="inline-flex items-center gap-1.5 rounded-lg bg-teal-50 px-2.5 py-1 text-xs font-bold text-teal-700">
                <Sparkles className="h-3.5 w-3.5" />
                Current Plan
              </span>
              <StatusBadge
                label={subscription.status}
                tone={subscription.status === "Active" ? "emerald" : "amber"}
              />
            </div>
            <h2 className="mt-2 text-2xl font-bold text-navy-900">{currentPlan.name}</h2>
            <p className="mt-0.5 text-sm text-slate-500">
              {formatINR(currentPlan.price)} / {currentPlan.periodLabel} • Renews on{" "}
              <span className="font-semibold text-navy-900">
                {formatIndianDate(subscription.renewalDate)}
              </span>
            </p>
          </div>

          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => setManageOpen(true)}
              className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-navy-900 hover:bg-slate-50"
            >
              Manage Subscription
            </button>
            <button
              type="button"
              onClick={() => setUpgradeOpen(true)}
              className="rounded-xl bg-teal-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-teal-700"
            >
              Pay &amp; Upgrade Plan
            </button>
          </div>
        </div>

        {/* Quotas */}
        <div className="mt-6 grid gap-6 sm:grid-cols-2">
          <div className="rounded-xl border border-slate-100 bg-slate-50/70 p-4">
            <div className="flex items-center justify-between text-xs font-semibold">
              <span className="text-slate-600">Student Limit Usage</span>
              <span className="text-navy-900 tabular-nums">
                {students.length} / {currentPlan.studentLimit} students
              </span>
            </div>
            <div className="mt-2.5 h-2.5 w-full overflow-hidden rounded-full bg-slate-200">
              <div
                className="h-full rounded-full bg-teal-600 transition-all"
                style={{ width: `${studentPct}%` }}
              />
            </div>
            <p className="mt-2 text-xs text-slate-500">
              {Math.max(0, currentPlan.studentLimit - students.length)} student slots remaining
            </p>
          </div>

          <div className="rounded-xl border border-slate-100 bg-slate-50/70 p-4">
            <div className="flex items-center justify-between text-xs font-semibold">
              <span className="text-slate-600">WhatsApp Message Limit</span>
              <span className="text-navy-900 tabular-nums">
                {subscription.whatsappUsedThisMonth} / {currentPlan.whatsappLimit} alerts
              </span>
            </div>
            <div className="mt-2.5 h-2.5 w-full overflow-hidden rounded-full bg-slate-200">
              <div
                className="h-full rounded-full bg-emerald-600 transition-all"
                style={{ width: `${waPct}%` }}
              />
            </div>
            <p className="mt-2 text-xs text-slate-500">Resets monthly on your billing date</p>
          </div>
        </div>
      </div>

      {/* Direct Plans Grid (Pay via QR Code to Unlock Access) */}
      <div className="space-y-3">
        <div>
          <h3 className="text-base font-bold text-navy-900">Available SaaS Plans</h3>
          <p className="text-xs text-slate-500">
            Select a paid plan to scan the App Creator&apos;s QR code and unlock access after payment.
          </p>
        </div>
        {!isOwner && !ownerQrUrl && (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-200 bg-amber-50 p-3.5 text-xs text-amber-900">
            <div className="flex items-start gap-2.5">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
              <p>
                App Creator QR code has not been uploaded yet. Once the creator uploads it, users will see the QR code here to pay and unlock plans.
              </p>
            </div>
            <Link
              href="/login?role=admin&next=/dashboard/billing"
              className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-amber-900 px-3 py-1.5 font-semibold text-white hover:bg-amber-800"
            >
              <LogIn className="h-3.5 w-3.5" />
              App Creator? Sign in to Upload QR
            </Link>
          </div>
        )}
        <div className="grid gap-4 md:grid-cols-3">
          {plans.map((p) => {
            const isCurrentActive =
              p.id === subscription.planId && subscription.status === "Active";
            return (
              <div
                key={p.id}
                className={`flex flex-col justify-between rounded-2xl border p-5 shadow-soft ${
                  isCurrentActive
                    ? "border-teal-500 bg-teal-50/40"
                    : "border-slate-200/80 bg-white"
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <h4 className="text-base font-bold text-navy-900">{p.name}</h4>
                    {isCurrentActive && <StatusBadge label="Unlocked" tone="emerald" />}
                  </div>
                  <p className="mt-2 text-2xl font-extrabold text-navy-900 tabular-nums">
                    {formatINR(p.price)}
                    <span className="text-xs font-medium text-slate-500"> / {p.periodLabel}</span>
                  </p>
                  <ul className="mt-4 space-y-2 text-xs text-slate-600">
                    {p.features.map((f) => (
                      <li key={f} className="flex items-start gap-2">
                        <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-teal-600" />
                        <span>{f}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <button
                  type="button"
                  onClick={() => handlePlanAction(p)}
                  className={`mt-5 inline-flex w-full items-center justify-center gap-1.5 rounded-xl py-2.5 text-xs font-semibold transition-colors ${
                    p.price === 0
                      ? "border border-slate-200 bg-slate-50 text-navy-900 hover:bg-slate-100"
                      : "bg-teal-600 text-white hover:bg-teal-700"
                  }`}
                >
                  {p.price > 0 && <QrCode className="h-3.5 w-3.5" />}
                  {p.price === 0
                    ? p.id === subscription.planId
                      ? "Current Free Trial"
                      : "Switch to Free Trial"
                    : isCurrentActive
                      ? `Renew ${p.name} (${formatINR(p.price)})`
                      : `Pay ${formatINR(p.price)} & Unlock`}
                </button>
              </div>
            );
          })}
        </div>
      </div>

      {/* Billing History */}
      <div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-soft">
        <div className="flex items-center gap-2 border-b border-slate-100 px-5 py-4">
          <CreditCard className="h-4 w-4 text-teal-600" />
          <h3 className="text-base font-semibold text-navy-900">SaaS Billing History</h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-100 bg-slate-50/70 text-xs font-semibold uppercase tracking-wider text-slate-500">
              <tr>
                <th className="px-5 py-3.5">Date</th>
                <th className="px-5 py-3.5">Plan</th>
                <th className="px-5 py-3.5">Payment / UTR</th>
                <th className="px-5 py-3.5">Amount</th>
                <th className="px-5 py-3.5">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {subscription.billingHistory.map((inv) => (
                <tr key={inv.id}>
                  <td className="px-5 py-3.5 font-medium text-navy-900">
                    {formatIndianDate(inv.date)}
                  </td>
                  <td className="px-5 py-3.5 text-slate-700">{inv.planName}</td>
                  <td className="px-5 py-3.5 text-xs text-slate-600">
                    <span className="font-medium">{inv.method || "PhonePe QR"}</span>
                    {inv.transactionRef && (
                      <span className="ml-1.5 font-mono text-slate-500">({inv.transactionRef})</span>
                    )}
                  </td>
                  <td className="px-5 py-3.5 font-bold text-navy-900 tabular-nums">
                    {formatINR(inv.amount)}
                  </td>
                  <td className="px-5 py-3.5">
                    <StatusBadge label={inv.status} tone="emerald" />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Choose Plan Modal */}
      <Modal
        open={upgradeOpen}
        onClose={() => setUpgradeOpen(false)}
        title="Choose Your ShikshaPay Plan"
        description="Select a paid plan to scan the QR code and unlock access."
        size="xl"
      >
        <div className="grid gap-4 md:grid-cols-3">
          {plans.map((p) => {
            const isCurrent = p.id === subscription.planId && subscription.status === "Active";
            return (
              <div
                key={p.id}
                className={`flex flex-col justify-between rounded-2xl border p-5 ${
                  isCurrent ? "border-teal-500 bg-teal-50/40" : "border-slate-200 bg-white"
                }`}
              >
                <div>
                  <h4 className="text-base font-bold text-navy-900">{p.name}</h4>
                  <p className="mt-2 text-2xl font-extrabold text-navy-900 tabular-nums">
                    {formatINR(p.price)}
                    <span className="text-xs font-medium text-slate-500"> / {p.periodLabel}</span>
                  </p>
                  <ul className="mt-4 space-y-2 text-xs text-slate-600">
                    {p.features.map((f) => (
                      <li key={f} className="flex items-start gap-2">
                        <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-teal-600" />
                        <span>{f}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <button
                  type="button"
                  onClick={() => handlePlanAction(p)}
                  className={`mt-5 inline-flex w-full items-center justify-center gap-1.5 rounded-xl py-2.5 text-xs font-semibold transition-colors ${
                    p.price === 0
                      ? "bg-slate-100 text-navy-900 hover:bg-slate-200"
                      : "bg-teal-600 text-white hover:bg-teal-700"
                  }`}
                >
                  {p.price > 0 && <QrCode className="h-3.5 w-3.5" />}
                  {p.price === 0
                    ? `Switch to ${p.name}`
                    : `Pay ${formatINR(p.price)} via QR Code`}
                </button>
              </div>
            );
          })}
        </div>
      </Modal>

      {/* QR-Only Subscription Payment Modal */}
      <Modal
        open={checkoutPlan !== null}
        onClose={() => setCheckoutPlan(null)}
        title={`Pay & Unlock ${checkoutPlan?.name ?? "Plan"}`}
        description={
          ownerQrUrl
            ? "Scan the QR code below to pay, then enter your 12-digit UTR to unlock your plan."
            : "Waiting for the App Creator to upload their payment QR code."
        }
        size="sm"
      >
        {checkoutPlan && (
          <form onSubmit={handleConfirmPlanPayment} className="space-y-4">
            <div className="flex items-center justify-between rounded-xl bg-slate-50 p-4 text-xs text-slate-700">
              <span className="font-semibold text-navy-900">{checkoutPlan.name}</span>
              <span className="text-base font-extrabold text-teal-700 tabular-nums">
                {formatINR(checkoutPlan.price)} / {checkoutPlan.periodLabel}
              </span>
            </div>

            {ownerQrUrl ? (
              <>
                <div className="rounded-xl border border-purple-200 bg-white p-5 text-center">
                  <div className="flex items-center justify-center gap-1.5 text-xs font-bold text-navy-900">
                    <QrCode className="h-4 w-4 text-purple-700" />
                    Scan &amp; Pay QR Code
                  </div>
                  <div className="mt-3 flex justify-center">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={ownerQrUrl}
                      alt="App Creator Payment QR Code"
                      className="h-56 w-56 rounded-xl border border-slate-200 bg-white object-contain p-1.5 shadow-soft"
                    />
                  </div>
                  <p className="mt-2.5 text-xs text-slate-500">
                    Pay {formatINR(checkoutPlan.price)} by scanning this QR code.
                  </p>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700">
                    Enter 12-digit UTR / Payment Reference No. *
                  </label>
                  <input
                    value={utrInput}
                    onChange={(e) => setUtrInput(e.target.value)}
                    placeholder="e.g. 435812349012"
                    required
                    minLength={8}
                    maxLength={35}
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 font-mono text-sm outline-none focus:border-teal-500"
                  />
                </div>

                <button
                  type="submit"
                  disabled={submittingPayment}
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-teal-600 px-4 py-3 text-sm font-semibold text-white shadow-sm hover:bg-teal-700 disabled:opacity-70"
                >
                  <CheckCircle2 className="h-4 w-4" />
                  {submittingPayment
                    ? "Verifying Payment..."
                    : `Verify Payment & Unlock ${checkoutPlan.name}`}
                </button>
              </>
            ) : (
              <div className="space-y-3 rounded-xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-900">
                <div className="flex items-start gap-2.5">
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
                  <div>
                    <p className="font-semibold">App Creator QR Code Not Uploaded Yet</p>
                    <p className="mt-1 text-amber-800">
                      {isOwner
                        ? "Close this dialog and upload your QR code in the 'App Creator QR Code Upload' box on this page."
                        : "Payment will be enabled once the App Creator uploads their QR code."}
                    </p>
                  </div>
                </div>
                {!isOwner && (
                  <Link
                    href="/login?role=admin&next=/dashboard/billing"
                    onClick={() => setCheckoutPlan(null)}
                    className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-amber-900 px-3 py-2 font-semibold text-white hover:bg-amber-800"
                  >
                    <LogIn className="h-3.5 w-3.5" />
                    Sign in as App Creator to Upload QR
                  </Link>
                )}
              </div>
            )}
          </form>
        )}
      </Modal>

      {/* Manage Subscription Modal */}
      <Modal
        open={manageOpen}
        onClose={() => setManageOpen(false)}
        title="Manage Subscription"
        size="sm"
      >
        <div className="space-y-4 text-sm">
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
            <div className="flex items-center gap-2 text-xs font-semibold text-teal-700">
              <ShieldCheck className="h-4 w-4" />
              Subscription Payment Mode
            </div>
            <p className="mt-1 font-semibold text-navy-900">
              QR Code Payment ({adminSettings.platformName || "App Creator"})
            </p>
            <p className="mt-0.5 text-xs text-slate-500">
              Next renewal date: {formatIndianDate(subscription.renewalDate)}
            </p>
          </div>

          <div className="flex items-center justify-between rounded-xl border border-slate-200 p-4">
            <div>
              <p className="font-semibold text-navy-900">Subscription Status</p>
              <p className="text-xs text-slate-500">Currently {subscription.status}</p>
            </div>
            {subscription.status === "Cancelled" ? (
              <button
                type="button"
                onClick={() => {
                  toggleSubscriptionStatus("Active");
                  showToast({ title: "Subscription resumed", variant: "success" });
                  setManageOpen(false);
                }}
                className="rounded-xl bg-teal-600 px-3.5 py-2 text-xs font-semibold text-white"
              >
                Resume Plan
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  toggleSubscriptionStatus("Cancelled");
                  showToast({
                    title: "Auto-renewal cancelled",
                    description: "Your access remains active until the end of the cycle.",
                    variant: "warning",
                  });
                  setManageOpen(false);
                }}
                className="rounded-xl border border-rose-200 px-3.5 py-2 text-xs font-semibold text-rose-600 hover:bg-rose-50"
              >
                Cancel Renewal
              </button>
            )}
          </div>
        </div>
      </Modal>
    </div>
  );
}
