"use client";

import React, { useEffect } from "react";
import { useForm } from "react-hook-form";
import { Save } from "lucide-react";
import { useApp } from "@/context/AppContext";
import { AdminPlatformSettings } from "@/types";

export default function AdminPlatformSettingsPage() {
  const { adminSettings, updateAdminSettings, showToast } = useApp();

  const { register, handleSubmit, reset } = useForm<AdminPlatformSettings>({
    defaultValues: adminSettings,
  });

  useEffect(() => {
    reset(adminSettings);
  }, [adminSettings, reset]);

  const onSubmit = (data: AdminPlatformSettings) => {
    updateAdminSettings({
      ...data,
      razorpayMandateFeePercent: Number(data.razorpayMandateFeePercent),
      whatsappPerMessageCost: Number(data.whatsappPerMessageCost),
    });
    showToast({
      title: "Platform settings updated",
      description: "Configuration saved to local demo state.",
      variant: "success",
    });
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-navy-900">Platform Settings</h1>
        <p className="mt-1 text-sm text-slate-500">
          Global SaaS branding, support contact details, and gateway fee configurations.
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
            className="inline-flex items-center gap-2 rounded-xl bg-teal-600 px-6 py-3 text-sm font-semibold text-white shadow-sm hover:bg-teal-700"
          >
            <Save className="h-4 w-4" />
            Save Platform Settings
          </button>
        </div>
      </form>
    </div>
  );
}
