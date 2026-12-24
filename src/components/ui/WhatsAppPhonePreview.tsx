import React from "react";
import { CheckCheck, ShieldCheck } from "lucide-react";

interface WhatsAppPhonePreviewProps {
  instituteName: string;
  recipientLabel?: string;
  message: string;
  timeLabel?: string;
}

export function WhatsAppPhonePreview({
  instituteName,
  recipientLabel = "Parent WhatsApp",
  message,
  timeLabel = "4:06 PM",
}: WhatsAppPhonePreviewProps) {
  return (
    <div className="mx-auto w-full max-w-[330px] overflow-hidden rounded-[26px] border border-slate-200 bg-[#EFEAE2] shadow-card">
      {/* Header */}
      <div className="flex items-center gap-3 bg-[#075E54] px-4 py-3 text-white">
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-teal-500 text-xs font-bold text-white">
          SP
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1.5">
            <p className="truncate text-sm font-semibold">{instituteName}</p>
            <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-emerald-300" />
          </div>
          <p className="text-[11px] text-emerald-100/90">Official Business Account • {recipientLabel}</p>
        </div>
      </div>

      {/* Chat Body */}
      <div className="space-y-3 p-4">
        <div className="mx-auto w-fit rounded-lg bg-white/80 px-2.5 py-0.5 text-[10px] font-medium text-slate-500 shadow-sm">
          TODAY
        </div>
        <div className="relative rounded-2xl rounded-tl-sm bg-white p-3.5 text-[13px] leading-relaxed text-slate-800 shadow-sm">
          <p className="whitespace-pre-line">{message}</p>
          <div className="mt-1.5 flex items-center justify-end gap-1 text-[10px] text-slate-400">
            <span>{timeLabel}</span>
            <CheckCheck className="h-3.5 w-3.5 text-sky-500" />
          </div>
        </div>
      </div>
    </div>
  );
}
