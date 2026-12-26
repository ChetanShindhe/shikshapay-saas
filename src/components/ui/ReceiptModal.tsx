"use client";

import React from "react";
import { CheckCircle2, ExternalLink, MessageSquare, Printer } from "lucide-react";
import { Modal } from "@/components/ui/Modal";
import { formatIndianDate, formatINR } from "@/lib/format";
import { buildPaymentReceiptWhatsAppText, buildWhatsAppDeepLink } from "@/lib/whatsapp";
import { PaymentRecord, Student, TeacherSettings } from "@/types";

interface ReceiptModalProps {
  open: boolean;
  onClose: () => void;
  payment: PaymentRecord | null;
  student: Student | null;
  batchName?: string;
  settings: TeacherSettings;
}

export function ReceiptModal({
  open,
  onClose,
  payment,
  student,
  batchName,
  settings,
}: ReceiptModalProps) {
  if (!payment || !student) return null;

  const whatsappText = buildPaymentReceiptWhatsAppText({
    instituteName: settings.instituteName,
    parentName: student.parentName,
    studentName: student.name,
    receiptNo: payment.receiptNo,
    billingMonth: payment.billingMonth,
    amountFormatted: formatINR(payment.amount),
    paymentDateFormatted: formatIndianDate(payment.paymentDate),
    method: payment.method,
    transactionRef: payment.transactionRef,
  });
  const whatsappUrl = buildWhatsAppDeepLink(student.parentPhone, whatsappText);

  return (
    <Modal open={open} onClose={onClose} title="Tuition Fee Receipt" size="md">
      <div className="rounded-2xl border border-slate-200 bg-white p-6">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-100 pb-5">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-teal-600">
              Official Payment Receipt
            </p>
            <h4 className="mt-1 text-xl font-bold text-navy-900">{settings.instituteName}</h4>
            <p className="mt-0.5 text-xs text-slate-500">{settings.instituteAddress}</p>
            <p className="text-xs text-slate-500">
              Contact: +91 {settings.phone} • UPI: {settings.upiId}
              {settings.upiNumber ? ` (${settings.upiNumber})` : ""}
            </p>
          </div>
          <div className="text-left sm:text-right">
            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700">
              <CheckCircle2 className="h-3.5 w-3.5" />
              {payment.status}
            </span>
            <p className="mt-2 text-xs text-slate-500">Receipt No.</p>
            <p className="text-sm font-bold text-navy-900 tabular-nums">{payment.receiptNo}</p>
          </div>
        </div>

        <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <p className="text-xs text-slate-500">Student Name</p>
            <p className="text-sm font-semibold text-navy-900">{student.name}</p>
          </div>
          <div>
            <p className="text-xs text-slate-500">Parent / Guardian</p>
            <p className="text-sm font-semibold text-navy-900">
              {student.parentName} (+91 {student.parentPhone})
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-500">Batch</p>
            <p className="text-sm font-medium text-slate-700">{batchName ?? "General Tuition"}</p>
          </div>
          <div>
            <p className="text-xs text-slate-500">Billing Month</p>
            <p className="text-sm font-medium text-slate-700">{payment.billingMonth}</p>
          </div>
          <div>
            <p className="text-xs text-slate-500">Payment Date</p>
            <p className="text-sm font-medium text-slate-700">{formatIndianDate(payment.paymentDate)}</p>
          </div>
          <div>
            <p className="text-xs text-slate-500">Payment Mode</p>
            <p className="text-sm font-medium text-slate-700">{payment.method}</p>
          </div>
        </div>

        <div className="mt-6 rounded-xl bg-slate-50 p-4">
          <div className="flex items-center justify-between text-sm text-slate-600">
            <span>Monthly Tuition Fee ({payment.billingMonth})</span>
            <span className="font-medium text-navy-900 tabular-nums">{formatINR(payment.amount)}</span>
          </div>
          <div className="mt-3 flex items-center justify-between border-t border-slate-200 pt-3">
            <span className="text-sm font-bold text-navy-900">Total Amount</span>
            <span className="text-lg font-bold text-teal-700 tabular-nums">
              {formatINR(payment.amount)}
            </span>
          </div>
          {payment.transactionRef && (
            <p className="mt-2 text-xs text-slate-500">Ref ID: {payment.transactionRef}</p>
          )}
        </div>

        <p className="mt-4 text-center text-xs text-slate-400">
          Generated digitally by ShikshaPay • No physical signature required
        </p>
      </div>

      <div className="mt-5 flex flex-wrap items-center justify-end gap-3 no-print">
        <button
          type="button"
          onClick={onClose}
          className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
        >
          Close
        </button>
        <a
          href={whatsappUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2 text-sm font-semibold text-emerald-700 hover:bg-emerald-100"
        >
          <MessageSquare className="h-4 w-4" />
          Send on WhatsApp
          <ExternalLink className="h-3.5 w-3.5" />
        </a>
        <button
          type="button"
          onClick={() => window.print()}
          className="inline-flex items-center gap-2 rounded-xl bg-teal-600 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-teal-700"
        >
          <Printer className="h-4 w-4" />
          Print / Save PDF
        </button>
      </div>
    </Modal>
  );
}
