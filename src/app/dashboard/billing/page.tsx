"use client";

import React, { useState } from "react";
import { Check, CreditCard, ShieldCheck, Sparkles } from "lucide-react";
import { Modal } from "@/components/ui/Modal";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { useApp } from "@/context/AppContext";
import { formatIndianDate, formatINR } from "@/lib/format";
import { PlanId } from "@/types";

export default function SubscriptionBillingPage() {
  const {
    plans,
    subscription,
    students,
    upgradeSubscription,
    toggleSubscriptionStatus,
    showToast,
  } = useApp();

  const [upgradeOpen, setUpgradeOpen] = useState(false);
  const [manageOpen, setManageOpen] = useState(false);

  const currentPlan = plans.find((p) => p.id === subscription.planId) ?? plans[2];
  const studentPct = Math.min(100, Math.round((students.length / currentPlan.studentLimit) * 100));
  const waPct = Math.min(
    100,
    Math.round((subscription.whatsappUsedThisMonth / currentPlan.whatsappLimit) * 100)
  );

  const handleSelectPlan = (planId: PlanId) => {
    upgradeSubscription(planId);
    const chosen = plans.find((p) => p.id === planId);
    showToast({
      title: "Subscription updated",
      description: `Switched to ${chosen?.name ?? planId} plan (simulated).`,
      variant: "success",
    });
    setUpgradeOpen(false);
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-navy-900">Subscription & Billing</h1>
        <p className="mt-1 text-sm text-slate-500">
          Manage your ShikshaPay SaaS plan, student & WhatsApp quotas, and renewal preferences.
        </p>
      </div>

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
              Upgrade Plan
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
              {currentPlan.studentLimit - students.length} student slots remaining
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

      {/* Upgrade Plan Modal */}
      <Modal
        open={upgradeOpen}
        onClose={() => setUpgradeOpen(false)}
        title="Choose Your ShikshaPay Plan"
        description="Frontend simulation — switch plans immediately to test limits."
        size="xl"
      >
        <div className="grid gap-4 md:grid-cols-3">
          {plans.map((p) => {
            const isCurrent = p.id === subscription.planId;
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
                  disabled={isCurrent}
                  onClick={() => handleSelectPlan(p.id)}
                  className={`mt-5 w-full rounded-xl py-2.5 text-xs font-semibold transition-colors ${
                    isCurrent
                      ? "bg-slate-200 text-slate-500 cursor-default"
                      : "bg-teal-600 text-white hover:bg-teal-700"
                  }`}
                >
                  {isCurrent ? "Current Plan" : `Switch to ${p.name}`}
                </button>
              </div>
            );
          })}
        </div>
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
              Auto-Renewal Payment Method
            </div>
            <p className="mt-1 font-semibold text-navy-900">UPI AutoPay • rajesh.kulkarni@okicici</p>
            <p className="mt-0.5 text-xs text-slate-500">
              Next billing date: {formatIndianDate(subscription.renewalDate)}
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
