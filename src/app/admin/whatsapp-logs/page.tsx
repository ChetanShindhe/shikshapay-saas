"use client";

import React from "react";
import { StatusBadge, getWhatsAppTone } from "@/components/ui/StatusBadge";
import { useApp } from "@/context/AppContext";
import { formatIndianDateTime } from "@/lib/format";

export default function AdminWhatsAppLogsPage() {
  const { whatsappLogs, adminTeachers, settings } = useApp();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-navy-900">
          Platform WhatsApp Delivery Logs
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          Monitor outbound absence alerts, fee reminders, and AutoPay notifications across institutes.
        </p>
      </div>

      <div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-soft">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-100 bg-slate-50/70 text-xs font-semibold uppercase tracking-wider text-slate-500">
              <tr>
                <th className="px-5 py-3.5">Institute</th>
                <th className="px-5 py-3.5">Recipient</th>
                <th className="px-5 py-3.5">Message Type</th>
                <th className="px-5 py-3.5">Content</th>
                <th className="px-5 py-3.5">Timestamp</th>
                <th className="px-5 py-3.5">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {whatsappLogs.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-5 py-10 text-center text-xs text-slate-500">
                    No WhatsApp delivery logs yet. Logs appear once registered teachers send notifications.
                  </td>
                </tr>
              ) : (
                whatsappLogs.map((log) => {
                  const logOwnerId = (log as { ownerId?: string }).ownerId;
                  const teacher = adminTeachers.find((t) => t.ownerId === logOwnerId);
                  return (
                    <tr key={log.id} className="hover:bg-slate-50/70">
                      <td className="px-5 py-3.5 font-medium text-navy-900 whitespace-nowrap">
                        {teacher?.instituteName || settings.instituteName || "—"}
                      </td>
                      <td className="px-5 py-3.5 whitespace-nowrap">
                        <p className="font-semibold text-navy-900">{log.parentName}</p>
                        <p className="text-xs text-slate-500">+91 {log.parentPhone}</p>
                      </td>
                      <td className="px-5 py-3.5 text-slate-600 whitespace-nowrap">{log.messageType}</td>
                      <td className="px-5 py-3.5 max-w-md text-xs text-slate-600">{log.content}</td>
                      <td className="px-5 py-3.5 text-xs text-slate-500 whitespace-nowrap">
                        {formatIndianDateTime(log.timestamp)}
                      </td>
                      <td className="px-5 py-3.5">
                        <StatusBadge label={log.status} tone={getWhatsAppTone(log.status)} />
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
