"use client";

import React, { useMemo, useState } from "react";
import { Search } from "lucide-react";
import { StatusBadge, getPaymentTone } from "@/components/ui/StatusBadge";
import { useApp } from "@/context/AppContext";
import { formatIndianDate, formatINR } from "@/lib/format";

export default function AdminTransactionsPage() {
  const { adminTransactions } = useApp();
  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState("all");

  const rows = useMemo(() => {
    return adminTransactions.filter((tx) => {
      if (typeFilter !== "all" && tx.type !== typeFilter) return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        return (
          tx.instituteName.toLowerCase().includes(q) ||
          tx.teacherName.toLowerCase().includes(q) ||
          tx.reference.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [adminTransactions, search, typeFilter]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-navy-900">Payment Transactions</h1>
        <p className="mt-1 text-sm text-slate-500">
          Platform-wide SaaS subscription charges and AutoPay fee settlements.
        </p>
      </div>

      <div className="grid gap-3 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-soft sm:grid-cols-12">
        <div className="relative sm:col-span-8">
          <Search className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-slate-400" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search institute, teacher, or reference ID..."
            className="w-full rounded-xl border border-slate-200 py-2 pl-9 pr-3 text-sm outline-none focus:border-teal-500"
          />
        </div>
        <div className="sm:col-span-4">
          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-teal-500"
          >
            <option value="all">All Transaction Types</option>
            <option value="Subscription">Subscription</option>
            <option value="Fee AutoPay Settlement">Fee AutoPay Settlement</option>
          </select>
        </div>
      </div>

      <div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-soft">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-100 bg-slate-50/70 text-xs font-semibold uppercase tracking-wider text-slate-500">
              <tr>
                <th className="px-5 py-3.5">Reference</th>
                <th className="px-5 py-3.5">Institute & Teacher</th>
                <th className="px-5 py-3.5">Type</th>
                <th className="px-5 py-3.5">Date</th>
                <th className="px-5 py-3.5">Amount</th>
                <th className="px-5 py-3.5">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {rows.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-5 py-10 text-center text-xs text-slate-500">
                    {adminTransactions.length === 0
                      ? "No payment transactions yet."
                      : "No transactions match your search or filter."}
                  </td>
                </tr>
              ) : (
                rows.map((tx) => (
                  <tr key={tx.id} className="hover:bg-slate-50/70">
                    <td className="px-5 py-3.5 font-mono text-xs font-semibold text-slate-700">
                      {tx.reference}
                    </td>
                    <td className="px-5 py-3.5">
                      <p className="font-semibold text-navy-900">{tx.instituteName}</p>
                      <p className="text-xs text-slate-500">{tx.teacherName}</p>
                    </td>
                    <td className="px-5 py-3.5 text-slate-600">{tx.type}</td>
                    <td className="px-5 py-3.5 text-slate-600">{formatIndianDate(tx.date)}</td>
                    <td className="px-5 py-3.5 font-bold text-navy-900 tabular-nums">
                      {formatINR(tx.amount)}
                    </td>
                    <td className="px-5 py-3.5">
                      <StatusBadge label={tx.status} tone={getPaymentTone(tx.status)} />
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
