"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  Check,
  CheckCircle2,
  Clock,
  Copy,
  ExternalLink,
  Link2,
  Repeat,
  Search,
  XCircle,
} from "lucide-react";
import { Modal } from "@/components/ui/Modal";
import { EmptyState, StatCard } from "@/components/ui/StatCard";
import { StatusBadge, getAutoPayTone } from "@/components/ui/StatusBadge";
import { useApp } from "@/context/AppContext";
import { formatINR, formatOrdinalDay } from "@/lib/format";
import { buildWhatsAppDeepLink } from "@/lib/whatsapp";

export default function AutoPayMandatesPage() {
  const { mandates, students, generateMandateLink, updateMandateStatus, showToast } = useApp();

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [genOpen, setGenOpen] = useState(false);
  const [selectedStudentId, setSelectedStudentId] = useState(students[0]?.id ?? "");
  const [customAmount, setCustomAmount] = useState(2500);
  const [customBillingDate, setCustomBillingDate] = useState(5);
  const [generatedLink, setGeneratedLink] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const counts = useMemo(() => {
    return {
      active: mandates.filter((m) => m.status === "Active").length,
      pending: mandates.filter((m) => m.status === "Pending").length,
      failed: mandates.filter((m) => m.status === "Failed").length,
      cancelled: mandates.filter((m) => m.status === "Cancelled").length,
    };
  }, [mandates]);

  const rows = useMemo(() => {
    return mandates
      .map((m) => ({
        ...m,
        student: students.find((s) => s.id === m.studentId),
      }))
      .filter((row) => {
        if (statusFilter !== "all" && row.status !== statusFilter) return false;
        if (search.trim()) {
          const q = search.toLowerCase();
          return (
            row.student?.name.toLowerCase().includes(q) ||
            row.student?.parentName.toLowerCase().includes(q) ||
            row.mandateId.toLowerCase().includes(q)
          );
        }
        return true;
      });
  }, [mandates, students, statusFilter, search]);

  const openGeneratorFor = (studentId?: string) => {
    const stu = students.find((s) => s.id === (studentId ?? students[0]?.id));
    setSelectedStudentId(stu?.id ?? "");
    setCustomAmount(stu?.monthlyFee ?? 2500);
    setCustomBillingDate(stu?.billingDate ?? 5);
    setGeneratedLink(null);
    setCopied(false);
    setGenOpen(true);
  };

  const handleGenerateLink = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedStudentId) return;
    const res = await generateMandateLink(
      selectedStudentId,
      Number(customAmount),
      Number(customBillingDate)
    );
    if (!res) return;
    const origin = typeof window !== "undefined" ? window.location.origin : "https://shikshapay.in";
    setGeneratedLink(`${origin}${res.portalPath}`);
    showToast({
      title: "UPI AutoPay Mandate Link Generated",
      description: `Mandate ${res.mandate.mandateId} created and WhatsApp link sent to parent.`,
      variant: "success",
    });
  };

  const handleCopy = () => {
    if (!generatedLink) return;
    navigator.clipboard?.writeText(generatedLink);
    setCopied(true);
    showToast({ title: "Link copied to clipboard", variant: "info" });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-navy-900">UPI AutoPay Mandates</h1>
          <p className="mt-1 text-sm text-slate-500">
            Manage recurring e-mandates and generate instant parent approval links (frontend demo).
          </p>
        </div>

        <button
          type="button"
          onClick={() => openGeneratorFor()}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-teal-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-teal-700"
        >
          <Link2 className="h-4 w-4" />
          Generate Mandate Link
        </button>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard
          title="Active Mandates"
          value={mandates.length > 0 ? counts.active : "—"}
          subtitle="Auto-debit enabled"
          icon={CheckCircle2}
          tone="emerald"
        />
        <StatCard
          title="Pending Mandates"
          value={mandates.length > 0 ? counts.pending : "—"}
          subtitle="Awaiting parent approval"
          icon={Clock}
          tone="amber"
        />
        <StatCard
          title="Failed Mandates"
          value={mandates.length > 0 ? counts.failed : "—"}
          subtitle="Retry or resend link"
          icon={XCircle}
          tone="rose"
        />
        <StatCard
          title="Cancelled Mandates"
          value={mandates.length > 0 ? counts.cancelled : "—"}
          subtitle="Revoked by parent"
          icon={Repeat}
          tone="navy"
        />
      </div>

      {/* Filters */}
      <div className="grid gap-3 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-soft sm:grid-cols-12">
        <div className="relative sm:col-span-8">
          <Search className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-slate-400" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by student, parent, or Mandate ID..."
            className="w-full rounded-xl border border-slate-200 py-2 pl-9 pr-3 text-sm outline-none focus:border-teal-500"
          />
        </div>
        <div className="sm:col-span-4">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-teal-500"
          >
            <option value="all">All Mandate Statuses</option>
            <option value="Active">Active</option>
            <option value="Pending">Pending</option>
            <option value="Failed">Failed</option>
            <option value="Cancelled">Cancelled</option>
          </select>
        </div>
      </div>

      {/* Table */}
      {rows.length === 0 ? (
        <EmptyState
          icon={Repeat}
          title="No mandates found"
          description="Generate a UPI AutoPay mandate link for a student to get started."
        />
      ) : (
        <div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-soft">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-100 bg-slate-50/70 text-xs font-semibold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-5 py-3.5">Student & Parent</th>
                  <th className="px-5 py-3.5">Mandate ID</th>
                  <th className="px-5 py-3.5">Monthly Amount</th>
                  <th className="px-5 py-3.5">Billing Date</th>
                  <th className="px-5 py-3.5">Status</th>
                  <th className="px-5 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {rows.map((row) => (
                  <tr key={row.id} className="hover:bg-slate-50/70">
                    <td className="px-5 py-3.5">
                      <p className="font-semibold text-navy-900">
                        {row.student?.name ?? "Unknown Student"}
                      </p>
                      <p className="text-xs text-slate-500">
                        {row.student?.parentName} {row.upiHandle ? `• ${row.upiHandle}` : ""}
                      </p>
                    </td>
                    <td className="px-5 py-3.5 font-mono text-xs font-semibold text-slate-700">
                      {row.mandateId}
                    </td>
                    <td className="px-5 py-3.5 font-bold text-navy-900 tabular-nums">
                      {formatINR(row.monthlyAmount)}
                    </td>
                    <td className="px-5 py-3.5 text-slate-600">
                      {formatOrdinalDay(row.billingDate)} monthly
                    </td>
                    <td className="px-5 py-3.5">
                      <StatusBadge label={row.status} tone={getAutoPayTone(row.status)} />
                    </td>
                    <td className="px-5 py-3.5">
                      <div className="flex items-center justify-end gap-2">
                        {row.student && (
                          <Link
                            href={`/parent/${row.student.slug}`}
                            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-semibold text-teal-700 hover:bg-slate-50"
                          >
                            Parent Demo
                            <ExternalLink className="h-3 w-3" />
                          </Link>
                        )}
                        {row.status !== "Active" ? (
                          <button
                            type="button"
                            onClick={() => openGeneratorFor(row.studentId)}
                            className="rounded-lg bg-teal-600 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-teal-700"
                          >
                            Resend Link
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => {
                              updateMandateStatus(row.id, "Cancelled");
                              showToast({
                                title: "Mandate paused/cancelled",
                                description: `${row.mandateId} status updated to Cancelled.`,
                                variant: "warning",
                              });
                            }}
                            className="rounded-lg border border-rose-200 px-2.5 py-1.5 text-xs font-semibold text-rose-600 hover:bg-rose-50"
                          >
                            Cancel
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Generate Mandate Link Modal */}
      <Modal
        open={genOpen}
        onClose={() => setGenOpen(false)}
        title="Generate UPI AutoPay Mandate Link"
        description="Simulate creating a recurring UPI e-mandate link for parents (no live gateway connected)."
      >
        <form onSubmit={handleGenerateLink} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700">Select Student</label>
            <select
              value={selectedStudentId}
              onChange={(e) => {
                const stu = students.find((s) => s.id === e.target.value);
                setSelectedStudentId(e.target.value);
                if (stu) {
                  setCustomAmount(stu.monthlyFee);
                  setCustomBillingDate(stu.billingDate);
                }
                setGeneratedLink(null);
              }}
              className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-teal-500"
            >
              {students.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name} (Parent: {s.parentName})
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700">Monthly Amount (₹)</label>
              <input
                type="number"
                value={customAmount}
                onChange={(e) => setCustomAmount(Number(e.target.value))}
                min={100}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-teal-500"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700">Billing Day (1–28)</label>
              <input
                type="number"
                value={customBillingDate}
                onChange={(e) => setCustomBillingDate(Number(e.target.value))}
                min={1}
                max={28}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-teal-500"
              />
            </div>
          </div>

          <button
            type="submit"
            className="w-full rounded-xl bg-teal-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-teal-700"
          >
            Generate Mandate Link
          </button>
        </form>

        {generatedLink && (
          <div className="mt-5 rounded-xl border border-emerald-200 bg-emerald-50/70 p-4">
            <p className="text-xs font-bold text-emerald-800">
              Mandate Link Ready & Shared on WhatsApp (Simulated)
            </p>
            <div className="mt-2 flex items-center gap-2">
              <input
                readOnly
                value={generatedLink}
                className="w-full rounded-lg border border-emerald-200 bg-white px-3 py-2 text-xs text-slate-700"
              />
              <button
                type="button"
                onClick={handleCopy}
                className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-emerald-700 px-3 py-2 text-xs font-semibold text-white hover:bg-emerald-800"
              >
                {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                {copied ? "Copied" : "Copy"}
              </button>
            </div>
            <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
              <Link
                href={generatedLink.replace(/^https?:\/\/[^/]+/, "")}
                className="inline-flex items-center gap-1 text-xs font-semibold text-teal-800 underline"
              >
                Test Parent AutoPay Approval Flow →
              </Link>
              {(() => {
                const stu = students.find((s) => s.id === selectedStudentId);
                if (!stu) return null;
                const msg = `Namaste ${stu.parentName} ji, please pay or enable monthly UPI AutoPay (₹${customAmount.toLocaleString(
                  "en-IN"
                )}) for ${stu.name}: ${generatedLink}`;
                return (
                  <a
                    href={buildWhatsAppDeepLink(stu.parentPhone, msg)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700"
                  >
                    Send in WhatsApp App
                    <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                );
              })()}
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
