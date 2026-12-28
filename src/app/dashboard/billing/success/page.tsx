"use client";

import React, { Suspense } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  ArrowLeft,
  CheckCircle2,
  ExternalLink,
  LayoutDashboard,
  Loader2,
  MessageSquare,
  Printer,
  Receipt,
} from "lucide-react";
import { useApp } from "@/context/AppContext";
import { formatIndianDate, formatINR } from "@/lib/format";
import {
  buildSubscriptionReceiptWhatsAppText,
  buildWhatsAppDeepLink,
} from "@/lib/whatsapp";

function SubscriptionSuccessContent() {
  const searchParams = useSearchParams();
  const invoiceId = searchParams.get("invoiceId") || "";
  const waAutoSent = searchParams.get("waSent") === "1";

  const { user, settings, subscription, plans, adminSettings } = useApp();

  const invoice =
    subscription.billingHistory.find((inv) => inv.id === invoiceId) ??
    subscription.billingHistory[0] ??
    null;

  if (!invoice) {
    return (
      <div className="mx-auto max-w-xl rounded-2xl border border-slate-200/80 bg-white p-8 text-center shadow-card">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-100 text-slate-600">
          <Receipt className="h-6 w-6" />
        </div>
        <h1 className="mt-4 text-xl font-bold text-navy-900">No Subscription Receipt Found</h1>
        <p className="mt-1.5 text-sm text-slate-500">
          Complete a subscription plan payment first to view and download your payment receipt.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Link
            href="/dashboard/billing"
            className="inline-flex items-center gap-2 rounded-xl bg-teal-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-teal-700"
          >
            Go to Subscription &amp; Billing
          </Link>
        </div>
      </div>
    );
  }

  const matchedPlan = plans.find((p) => p.name === invoice.planName);
  const receiptNo = invoice.receiptNo || invoice.id.toUpperCase();
  const teacherName = user?.name || settings.teacherName || "Teacher";
  const instituteName = settings.instituteName || user?.instituteName || "My Institute";
  const renewalDate = invoice.renewalDate || subscription.renewalDate;
  const paymentMethod = invoice.method || "PhonePe QR";
  const teacherPhone = settings.phone || user?.phone || "";

  const whatsappText = buildSubscriptionReceiptWhatsAppText({
    teacherName,
    instituteName,
    planName: invoice.planName,
    receiptNo,
    amountFormatted: formatINR(invoice.amount),
    paymentDateFormatted: formatIndianDate(invoice.date),
    renewalDateFormatted: formatIndianDate(renewalDate),
    method: paymentMethod,
    transactionRef: invoice.transactionRef,
  });
  const whatsappUrl = buildWhatsAppDeepLink(teacherPhone, whatsappText);

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      {/* Subscription Success Confirmation Banner */}
      <div className="rounded-2xl border border-emerald-200 bg-gradient-to-br from-emerald-50 via-white to-teal-50 p-6 shadow-card no-print">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-4">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-emerald-600 text-white shadow-sm">
              <CheckCircle2 className="h-7 w-7" />
            </div>
            <div>
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wide text-emerald-800">
                Payment Confirmed
              </span>
              <h1 className="mt-1.5 text-2xl font-bold tracking-tight text-navy-900">
                Subscription Successful!
              </h1>
              <p className="mt-1 text-sm text-slate-600">
                Your <span className="font-semibold text-navy-900">{invoice.planName}</span> plan is now active. Your official payment receipt is below.
              </p>
            </div>
          </div>

          {waAutoSent && (
            <span className="inline-flex shrink-0 items-center gap-1.5 self-start rounded-xl border border-emerald-200 bg-white px-3 py-1.5 text-xs font-semibold text-emerald-700 sm:self-center">
              <MessageSquare className="h-3.5 w-3.5" />
              Receipt Sent on WhatsApp
            </span>
          )}
        </div>
      </div>

      {/* Official Printable Subscription Payment Receipt */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-card sm:p-8">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-100 pb-6">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-teal-600">
              Official Subscription Payment Receipt
            </p>
            <h2 className="mt-1 text-2xl font-bold text-navy-900">
              {adminSettings.platformName || "ShikshaPay"} SaaS
            </h2>
            <p className="mt-1 text-xs text-slate-500">
              Support: {adminSettings.supportEmail || "support@shikshapay.in"}
              {adminSettings.supportPhone ? ` • +91 ${adminSettings.supportPhone}` : ""}
            </p>
          </div>

          <div className="text-left sm:text-right">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-700">
              <CheckCircle2 className="h-3.5 w-3.5" />
              {invoice.status}
            </span>
            <p className="mt-2.5 text-xs text-slate-500">Receipt Number</p>
            <p className="font-mono text-sm font-bold text-navy-900 tabular-nums">{receiptNo}</p>
          </div>
        </div>

        <div className="mt-6 grid grid-cols-1 gap-5 sm:grid-cols-2">
          <div>
            <p className="text-xs text-slate-500">Teacher / Subscriber Name</p>
            <p className="mt-0.5 text-sm font-semibold text-navy-900">{teacherName}</p>
          </div>
          <div>
            <p className="text-xs text-slate-500">Coaching / Institute Name</p>
            <p className="mt-0.5 text-sm font-semibold text-navy-900">{instituteName}</p>
          </div>
          <div>
            <p className="text-xs text-slate-500">Subscribed Plan</p>
            <p className="mt-0.5 text-sm font-semibold text-teal-700">{invoice.planName}</p>
            {matchedPlan && (
              <p className="text-xs text-slate-500">
                Up to {matchedPlan.studentLimit} students • {matchedPlan.whatsappLimit} WA alerts/mo
              </p>
            )}
          </div>
          <div>
            <p className="text-xs text-slate-500">Payment Mode</p>
            <p className="mt-0.5 text-sm font-medium text-navy-900">{paymentMethod}</p>
          </div>
          <div>
            <p className="text-xs text-slate-500">Payment Date</p>
            <p className="mt-0.5 text-sm font-medium text-navy-900">
              {formatIndianDate(invoice.date)}
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-500">Next Renewal / Valid Until</p>
            <p className="mt-0.5 text-sm font-medium text-navy-900">
              {renewalDate ? formatIndianDate(renewalDate) : "—"}
            </p>
          </div>
        </div>

        <div className="mt-6 rounded-xl border border-slate-100 bg-slate-50 p-5">
          <div className="flex items-center justify-between text-sm text-slate-600">
            <span>{invoice.planName} Plan Subscription</span>
            <span className="font-semibold text-navy-900 tabular-nums">
              {formatINR(invoice.amount)}
            </span>
          </div>
          <div className="mt-3 flex items-center justify-between border-t border-slate-200 pt-3">
            <span className="text-sm font-bold text-navy-900">Total Amount Paid</span>
            <span className="text-xl font-extrabold text-teal-700 tabular-nums">
              {formatINR(invoice.amount)}
            </span>
          </div>
          {invoice.transactionRef && (
            <p className="mt-2 font-mono text-xs text-slate-500">
              UTR / Transaction Ref: {invoice.transactionRef}
            </p>
          )}
        </div>

        <p className="mt-5 text-center text-xs text-slate-400">
          Generated digitally by ShikshaPay SaaS • No physical signature required
        </p>
      </div>

      {/* Action Buttons */}
      <div className="flex flex-wrap items-center justify-between gap-3 no-print">
        <div className="flex flex-wrap items-center gap-3">
          <Link
            href="/dashboard"
            className="inline-flex items-center gap-2 rounded-xl bg-navy-900 px-5 py-2.5 text-sm font-semibold text-white hover:bg-navy-800"
          >
            <LayoutDashboard className="h-4 w-4" />
            Go to Dashboard
          </Link>
          <Link
            href="/dashboard/billing"
            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Billing
          </Link>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <a
            href={whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-sm font-semibold text-emerald-700 hover:bg-emerald-100"
          >
            <MessageSquare className="h-4 w-4" />
            Send Receipt on WhatsApp
            <ExternalLink className="h-3.5 w-3.5" />
          </a>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-2 rounded-xl bg-teal-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-teal-700"
          >
            <Printer className="h-4 w-4" />
            Print / Download Receipt
          </button>
        </div>
      </div>
    </div>
  );
}

export default function SubscriptionSuccessPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-[40vh] items-center justify-center">
          <Loader2 className="h-6 w-6 animate-spin text-teal-600" />
        </div>
      }
    >
      <SubscriptionSuccessContent />
    </Suspense>
  );
}
