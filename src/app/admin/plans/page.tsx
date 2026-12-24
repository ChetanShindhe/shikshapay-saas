"use client";

import React, { useState } from "react";
import { Check, Edit3 } from "lucide-react";
import { Modal } from "@/components/ui/Modal";
import { useApp } from "@/context/AppContext";
import { formatINR } from "@/lib/format";
import { SubscriptionPlan } from "@/types";

export default function AdminPlansPage() {
  const { plans, updatePlanDetails, showToast } = useApp();
  const [editingPlan, setEditingPlan] = useState<SubscriptionPlan | null>(null);
  const [price, setPrice] = useState(0);
  const [studentLimit, setStudentLimit] = useState(0);
  const [whatsappLimit, setWhatsappLimit] = useState(0);

  const openEdit = (p: SubscriptionPlan) => {
    setEditingPlan(p);
    setPrice(p.price);
    setStudentLimit(p.studentLimit);
    setWhatsappLimit(p.whatsappLimit);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingPlan) return;
    updatePlanDetails(editingPlan.id, {
      price: Number(price),
      studentLimit: Number(studentLimit),
      whatsappLimit: Number(whatsappLimit),
    });
    showToast({
      title: "Plan updated",
      description: `${editingPlan.name} pricing and limits updated across the platform.`,
      variant: "success",
    });
    setEditingPlan(null);
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-navy-900">Plans & Pricing</h1>
        <p className="mt-1 text-sm text-slate-500">
          Configure SaaS pricing tiers, student caps, and monthly WhatsApp alert quotas.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        {plans.map((p) => (
          <div
            key={p.id}
            className="flex flex-col justify-between rounded-2xl border border-slate-200/80 bg-white p-6 shadow-soft"
          >
            <div>
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-bold text-navy-900">{p.name}</h2>
                <button
                  type="button"
                  onClick={() => openEdit(p)}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  <Edit3 className="h-3.5 w-3.5" />
                  Edit
                </button>
              </div>
              <p className="mt-3 text-3xl font-extrabold text-navy-900 tabular-nums">
                {formatINR(p.price)}
                <span className="text-sm font-medium text-slate-500"> / {p.periodLabel}</span>
              </p>

              <div className="mt-4 grid grid-cols-2 gap-2 rounded-xl bg-slate-50 p-3 text-xs">
                <div>
                  <p className="text-slate-500">Student Cap</p>
                  <p className="font-bold text-navy-900">{p.studentLimit}</p>
                </div>
                <div>
                  <p className="text-slate-500">WhatsApp Quota</p>
                  <p className="font-bold text-navy-900">{p.whatsappLimit}/mo</p>
                </div>
              </div>

              <ul className="mt-4 space-y-2 text-sm text-slate-600">
                {p.features.map((f) => (
                  <li key={f} className="flex items-start gap-2">
                    <Check className="mt-0.5 h-4 w-4 shrink-0 text-teal-600" />
                    <span>{f}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        ))}
      </div>

      <Modal
        open={editingPlan !== null}
        onClose={() => setEditingPlan(null)}
        title={`Edit ${editingPlan?.name ?? "Plan"}`}
        size="sm"
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700">Price (₹)</label>
            <input
              type="number"
              min={0}
              value={price}
              onChange={(e) => setPrice(Number(e.target.value))}
              className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-teal-500"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700">Student Limit</label>
            <input
              type="number"
              min={1}
              value={studentLimit}
              onChange={(e) => setStudentLimit(Number(e.target.value))}
              className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-teal-500"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700">
              WhatsApp Alerts Limit
            </label>
            <input
              type="number"
              min={1}
              value={whatsappLimit}
              onChange={(e) => setWhatsappLimit(Number(e.target.value))}
              className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-teal-500"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setEditingPlan(null)}
              className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-xl bg-teal-600 px-4 py-2 text-xs font-semibold text-white hover:bg-teal-700"
            >
              Save Plan
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
