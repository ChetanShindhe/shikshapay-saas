"use client";

import React from "react";
import { AlertCircle, CheckCircle2, Info, MessageSquare, TriangleAlert, X } from "lucide-react";
import { useApp } from "@/context/AppContext";

export function ToastContainer() {
  const { toasts, dismissToast } = useApp();

  if (toasts.length === 0) return null;

  return (
    <div className="fixed bottom-4 right-4 z-[60] flex w-full max-w-sm flex-col gap-2.5 px-4 sm:px-0 no-print">
      {toasts.map((toast) => {
        const variant = toast.variant ?? "success";
        const Icon =
          variant === "whatsapp"
            ? MessageSquare
            : variant === "success"
            ? CheckCircle2
            : variant === "error"
            ? AlertCircle
            : variant === "warning"
            ? TriangleAlert
            : Info;
        const iconColor =
          variant === "whatsapp" || variant === "success"
            ? "text-emerald-600"
            : variant === "error"
            ? "text-rose-600"
            : variant === "warning"
            ? "text-amber-600"
            : "text-teal-600";

        return (
          <div
            key={toast.id}
            className={`flex items-start gap-3 rounded-xl border p-3.5 shadow-elevated transition-all ${
              variant === "whatsapp"
                ? "border-emerald-300 bg-emerald-50/95"
                : "border-slate-200 bg-white"
            }`}
          >
            <Icon className={`mt-0.5 h-5 w-5 shrink-0 ${iconColor}`} />
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2">
                <p className="text-sm font-semibold text-navy-900">{toast.title}</p>
                {variant === "whatsapp" && (
                  <span className="rounded-full bg-emerald-600 px-2 py-0.5 text-[10px] font-bold text-white">
                    Message Sent
                  </span>
                )}
              </div>
              {toast.description && (
                <p className="mt-0.5 text-xs leading-relaxed text-slate-600">{toast.description}</p>
              )}
            </div>
            <button
              type="button"
              onClick={() => dismissToast(toast.id)}
              className="rounded-md p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
              aria-label="Dismiss notification"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
