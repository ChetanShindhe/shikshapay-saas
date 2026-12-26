"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { useForm } from "react-hook-form";
import {
  ArrowUpDown,
  ChevronLeft,
  ChevronRight,
  Edit3,
  ExternalLink,
  Eye,
  Plus,
  Search,
  Trash2,
  Users,
} from "lucide-react";
import { ConfirmDialog, Modal } from "@/components/ui/Modal";
import { EmptyState } from "@/components/ui/StatCard";
import { StatusBadge, getAutoPayTone, getPaymentTone } from "@/components/ui/StatusBadge";
import { useApp } from "@/context/AppContext";
import {
  computeStudentAttendanceStats,
  formatMonthLabel,
  getAttendanceBarColor,
  getAttendancePercentageTone,
  getAvailableAttendanceMonths,
} from "@/lib/attendance";
import {
  formatBatchLabel,
  formatIndianDate,
  formatINR,
  formatOrdinalDay,
  getBatchYear,
  getInitials,
  getTodayISO,
} from "@/lib/format";
import { AutoPayStatus, PaymentStatus, Student } from "@/types";

interface StudentFormValues {
  name: string;
  parentName: string;
  parentPhone: string;
  batchId: string;
  monthlyFee: number;
  billingDate: number;
  autoPayStatus: AutoPayStatus;
  paymentStatus: PaymentStatus;
}

const PAGE_SIZE = 7;

export default function StudentsPage() {
  const { students, batches, attendance, settings, addStudent, updateStudent, deleteStudent, showToast } = useApp();

  const activeYear = settings.academicYear || String(new Date().getFullYear());
  const batchYears = useMemo(
    () =>
      Array.from(new Set(batches.map((b) => getBatchYear(b, activeYear)))).sort((a, b) =>
        b.localeCompare(a)
      ),
    [batches, activeYear]
  );

  const [search, setSearch] = useState("");
  const [batchYearFilter, setBatchYearFilter] = useState("all");
  const [batchFilter, setBatchFilter] = useState("all");
  const [modalBatchYear, setModalBatchYear] = useState("all");
  const [attendanceMonth, setAttendanceMonth] = useState(getTodayISO().slice(0, 7));
  const [sortAsc, setSortAsc] = useState(true);
  const [page, setPage] = useState(1);

  const availableMonths = useMemo(() => getAvailableAttendanceMonths(attendance), [attendance]);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingStudent, setEditingStudent] = useState<Student | null>(null);
  const [viewingStudent, setViewingStudent] = useState<Student | null>(null);
  const [deletingStudent, setDeletingStudent] = useState<Student | null>(null);

  const {
    register,
    handleSubmit,
    reset,
    setValue,
    formState: { errors },
  } = useForm<StudentFormValues>({
    defaultValues: {
      batchId: batches[0]?.id ?? "",
      monthlyFee: batches[0]?.defaultFee ?? 2500,
      billingDate: 5,
      autoPayStatus: "Pending",
      paymentStatus: "Pending",
    },
  });

  const modalBatches = useMemo(() => {
    if (modalBatchYear === "all") return batches;
    return batches.filter((b) => getBatchYear(b, activeYear) === modalBatchYear);
  }, [batches, modalBatchYear, activeYear]);

  const modalBatchesByYear = useMemo(() => {
    const grouped = new Map<string, typeof batches>();
    for (const b of modalBatches) {
      const yr = getBatchYear(b, activeYear);
      const list = grouped.get(yr) ?? [];
      list.push(b);
      grouped.set(yr, list);
    }
    return Array.from(grouped.entries()).sort(([a], [b]) => b.localeCompare(a));
  }, [modalBatches, activeYear]);

  const openAddModal = () => {
    setEditingStudent(null);
    const preferredYear = batchYears.includes(activeYear)
      ? activeYear
      : batchYears[0] ?? "all";
    setModalBatchYear(preferredYear);
    const yearBatches =
      preferredYear === "all"
        ? batches
        : batches.filter((b) => getBatchYear(b, activeYear) === preferredYear);
    const defaultBatch = yearBatches[0] ?? batches[0];
    reset({
      name: "",
      parentName: "",
      parentPhone: "",
      batchId: defaultBatch?.id ?? "",
      monthlyFee: defaultBatch?.defaultFee ?? 2500,
      billingDate: 5,
      autoPayStatus: "Pending",
      paymentStatus: "Pending",
    });
    setModalOpen(true);
  };

  const openEditModal = (stu: Student) => {
    setEditingStudent(stu);
    const currentBatch = batches.find((b) => b.id === stu.batchId);
    setModalBatchYear(currentBatch ? getBatchYear(currentBatch, activeYear) : "all");
    reset({
      name: stu.name,
      parentName: stu.parentName,
      parentPhone: stu.parentPhone,
      batchId: stu.batchId,
      monthlyFee: stu.monthlyFee,
      billingDate: stu.billingDate,
      autoPayStatus: stu.autoPayStatus,
      paymentStatus: stu.paymentStatus,
    });
    setModalOpen(true);
  };

  const handleModalBatchYearChange = (nextYear: string) => {
    setModalBatchYear(nextYear);
    const matching =
      nextYear === "all"
        ? batches
        : batches.filter((b) => getBatchYear(b, activeYear) === nextYear);
    const first = matching[0];
    setValue("batchId", first?.id ?? "");
    if (first && !editingStudent) {
      setValue("monthlyFee", first.defaultFee);
    }
  };

  const onSubmit = async (data: StudentFormValues) => {
    if (editingStudent) {
      await updateStudent(editingStudent.id, {
        ...data,
        monthlyFee: Number(data.monthlyFee),
        billingDate: Number(data.billingDate),
      });
      showToast({
        title: "Student updated",
        description: `${data.name}'s profile has been updated.`,
        variant: "success",
      });
      setModalOpen(false);
    } else {
      const created = await addStudent({
        ...data,
        monthlyFee: Number(data.monthlyFee),
        billingDate: Number(data.billingDate),
      });
      if (created) {
        showToast({
          title: "Student added",
          description: `${data.name} enrolled successfully.`,
          variant: "success",
        });
        setModalOpen(false);
      }
    }
  };

  const filtered = useMemo(() => {
    return students
      .filter((s) => {
        if (batchYearFilter !== "all") {
          const batch = batches.find((b) => b.id === s.batchId);
          if (!batch || getBatchYear(batch, activeYear) !== batchYearFilter) return false;
        }
        if (batchFilter !== "all" && s.batchId !== batchFilter) return false;
        if (search.trim()) {
          const q = search.toLowerCase();
          return (
            s.name.toLowerCase().includes(q) ||
            s.parentName.toLowerCase().includes(q) ||
            s.parentPhone.includes(q)
          );
        }
        return true;
      })
      .sort((a, b) => (sortAsc ? a.name.localeCompare(b.name) : b.name.localeCompare(a.name)));
  }, [students, batches, batchYearFilter, batchFilter, activeYear, search, sortAsc]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const paginated = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  const getBatchName = (batchId: string) => {
    const batch = batches.find((b) => b.id === batchId);
    return batch ? formatBatchLabel(batch, activeYear) : "Unassigned";
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-navy-900">Student Management</h1>
          <p className="mt-1 text-sm text-slate-500">
            Manage enrolled students, parent WhatsApp contacts, monthly fees, and AutoPay status.
          </p>
        </div>

        <button
          type="button"
          onClick={openAddModal}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-teal-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-teal-700"
        >
          <Plus className="h-4 w-4" />
          Add Student
        </button>
      </div>

      {/* Filters */}
      <div className="grid gap-3 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-soft sm:grid-cols-12">
        <div className="relative sm:col-span-3">
          <Search className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-slate-400" />
          <input
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Search student, parent, or WhatsApp..."
            className="w-full rounded-xl border border-slate-200 py-2 pl-9 pr-3 text-sm outline-none focus:border-teal-500"
          />
        </div>

        <div className="sm:col-span-2">
          <select
            value={batchYearFilter}
            onChange={(e) => {
              setBatchYearFilter(e.target.value);
              setBatchFilter("all");
              setPage(1);
            }}
            aria-label="Filter by Batch Year"
            className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-teal-500"
          >
            <option value="all">All Years</option>
            {batchYears.map((yr) => (
              <option key={yr} value={yr}>
                {yr} Batches
              </option>
            ))}
          </select>
        </div>

        <div className="sm:col-span-3">
          <select
            value={batchFilter}
            onChange={(e) => {
              setBatchFilter(e.target.value);
              setPage(1);
            }}
            className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-teal-500"
          >
            <option value="all">All Batches ({filtered.length})</option>
            {(batchYearFilter === "all"
              ? batches
              : batches.filter((b) => getBatchYear(b, activeYear) === batchYearFilter)
            ).map((b) => (
              <option key={b.id} value={b.id}>
                {formatBatchLabel(b, activeYear)}
              </option>
            ))}
          </select>
        </div>

        <div className="sm:col-span-2">
          <select
            value={attendanceMonth}
            onChange={(e) => setAttendanceMonth(e.target.value)}
            aria-label="Attendance Month"
            className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-teal-500"
          >
            {availableMonths.map((key) => (
              <option key={key} value={key}>
                {formatMonthLabel(key)}
              </option>
            ))}
            <option value="all">All Months</option>
          </select>
        </div>

        <div className="sm:col-span-2">
          <button
            type="button"
            onClick={() => setSortAsc((v) => !v)}
            className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            <ArrowUpDown className="h-4 w-4 text-slate-400" />
            {sortAsc ? "A–Z" : "Z–A"}
          </button>
        </div>
      </div>

      {/* List / Table */}
      {filtered.length === 0 ? (
        <EmptyState
          icon={Users}
          title="No matching students"
          description="Try adjusting your search query or add a new student to this batch."
          action={
            <button
              type="button"
              onClick={openAddModal}
              className="rounded-xl bg-teal-600 px-4 py-2 text-xs font-semibold text-white hover:bg-teal-700"
            >
              Add Student
            </button>
          }
        />
      ) : (
        <>
          {/* Mobile Card View */}
          <div className="space-y-3 lg:hidden">
            {paginated.map((stu) => {
              const att = computeStudentAttendanceStats(stu.id, attendance, {
                monthKey: attendanceMonth,
              });
              return (
                <div
                  key={stu.id}
                  className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-soft"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <span className="flex h-10 w-10 items-center justify-center rounded-full bg-teal-100 text-xs font-bold text-teal-800">
                        {getInitials(stu.name)}
                      </span>
                      <div>
                        <p className="font-semibold text-navy-900">{stu.name}</p>
                        <p className="text-xs text-slate-500">{getBatchName(stu.batchId)}</p>
                      </div>
                    </div>
                    <StatusBadge label={stu.paymentStatus} tone={getPaymentTone(stu.paymentStatus)} />
                  </div>

                  <div className="mt-3 grid grid-cols-2 gap-2 border-t border-slate-100 pt-3 text-xs">
                    <div>
                      <span className="text-slate-400">Parent:</span>{" "}
                      <span className="font-medium text-slate-700">{stu.parentName}</span>
                    </div>
                    <div>
                      <span className="text-slate-400">WhatsApp:</span>{" "}
                      <span className="font-medium text-slate-700">+91 {stu.parentPhone}</span>
                    </div>
                    <div>
                      <span className="text-slate-400">Fee:</span>{" "}
                      <span className="font-semibold text-navy-900 tabular-nums">
                        {formatINR(stu.monthlyFee)}/mo
                      </span>
                    </div>
                    <div>
                      <span className="text-slate-400">AutoPay:</span>{" "}
                      <StatusBadge label={stu.autoPayStatus} tone={getAutoPayTone(stu.autoPayStatus)} />
                    </div>
                    <div className="col-span-2 flex items-center justify-between rounded-lg bg-slate-50 px-2.5 py-1.5 tabular-nums">
                      <span className="text-slate-500">
                        Attendance ({formatMonthLabel(attendanceMonth)}):{" "}
                        <strong className="text-emerald-700">{att.attended}P</strong> /{" "}
                        <strong className="text-rose-600">{att.absent}A</strong> ({att.total})
                      </span>
                      <StatusBadge
                        label={att.percentage !== null ? `${att.percentage}%` : "—"}
                        tone={getAttendancePercentageTone(att.percentage)}
                      />
                    </div>
                  </div>

                  <div className="mt-3 flex items-center justify-end gap-2 border-t border-slate-100 pt-3">
                    <button
                      type="button"
                      onClick={() => setViewingStudent(stu)}
                      className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700"
                    >
                      View
                    </button>
                    <button
                      type="button"
                      onClick={() => openEditModal(stu)}
                      className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-teal-700"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeletingStudent(stu)}
                      className="rounded-lg border border-rose-200 px-3 py-1.5 text-xs font-semibold text-rose-600"
                    >
                      Delete
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Desktop Table View */}
          <div className="hidden overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-soft lg:block">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-slate-100 bg-slate-50/70 text-xs font-semibold uppercase tracking-wider text-slate-500">
                  <tr>
                    <th className="px-5 py-3.5">Student</th>
                    <th className="px-5 py-3.5">Parent & WhatsApp</th>
                    <th className="px-5 py-3.5">Assigned Batch</th>
                    <th className="px-5 py-3.5">Monthly Attendance</th>
                    <th className="px-5 py-3.5">Fee / Billing</th>
                    <th className="px-5 py-3.5">AutoPay</th>
                    <th className="px-5 py-3.5">Payment</th>
                    <th className="px-5 py-3.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {paginated.map((stu) => {
                    const att = computeStudentAttendanceStats(stu.id, attendance, {
                      monthKey: attendanceMonth,
                    });
                    return (
                      <tr key={stu.id} className="hover:bg-slate-50/70">
                        <td className="px-5 py-3.5">
                          <div className="flex items-center gap-3">
                            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-teal-100 text-xs font-bold text-teal-800">
                              {getInitials(stu.name)}
                            </span>
                            <span className="font-semibold text-navy-900">{stu.name}</span>
                          </div>
                        </td>
                        <td className="px-5 py-3.5">
                          <p className="font-medium text-navy-900">{stu.parentName}</p>
                          <p className="text-xs text-slate-500">+91 {stu.parentPhone}</p>
                        </td>
                        <td className="px-5 py-3.5 text-slate-600">{getBatchName(stu.batchId)}</td>
                        <td className="px-5 py-3.5 tabular-nums">
                          <div className="flex items-center gap-2">
                            <StatusBadge
                              label={att.percentage !== null ? `${att.percentage}%` : "No data"}
                              tone={getAttendancePercentageTone(att.percentage)}
                            />
                          </div>
                          <p className="mt-1 text-xs text-slate-500">
                            <span className="font-semibold text-emerald-700">{att.attended}</span> attended •{" "}
                            <span className="font-semibold text-rose-600">{att.absent}</span> absent ({att.total})
                          </p>
                        </td>
                        <td className="px-5 py-3.5 tabular-nums">
                          <p className="font-semibold text-navy-900">{formatINR(stu.monthlyFee)}</p>
                          <p className="text-xs text-slate-500">
                            Every {formatOrdinalDay(stu.billingDate)}
                          </p>
                        </td>
                        <td className="px-5 py-3.5">
                          <StatusBadge label={stu.autoPayStatus} tone={getAutoPayTone(stu.autoPayStatus)} />
                        </td>
                        <td className="px-5 py-3.5">
                          <StatusBadge label={stu.paymentStatus} tone={getPaymentTone(stu.paymentStatus)} />
                        </td>
                        <td className="px-5 py-3.5">
                          <div className="flex items-center justify-end gap-1.5">
                            <button
                              type="button"
                              onClick={() => setViewingStudent(stu)}
                              title="View Details"
                              className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-navy-900"
                            >
                              <Eye className="h-4 w-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => openEditModal(stu)}
                              title="Edit Student"
                              className="rounded-lg p-1.5 text-slate-500 hover:bg-teal-50 hover:text-teal-700"
                            >
                              <Edit3 className="h-4 w-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setDeletingStudent(stu)}
                              title="Delete Student"
                              className="rounded-lg p-1.5 text-slate-500 hover:bg-rose-50 hover:text-rose-600"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* Pagination */}
          <div className="flex items-center justify-between rounded-2xl border border-slate-200/80 bg-white px-4 py-3 text-xs text-slate-600 shadow-soft">
            <span>
              Showing {(safePage - 1) * PAGE_SIZE + 1}–{Math.min(safePage * PAGE_SIZE, filtered.length)} of{" "}
              {filtered.length} students
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={safePage <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 font-semibold disabled:opacity-40"
              >
                <ChevronLeft className="h-3.5 w-3.5" />
                Prev
              </button>
              <span className="font-semibold">
                {safePage} / {totalPages}
              </span>
              <button
                type="button"
                disabled={safePage >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 font-semibold disabled:opacity-40"
              >
                Next
                <ChevronRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </>
      )}

      {/* Add / Edit Student Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingStudent ? "Edit Student" : "Add New Student"}
        description="Enter student and parent WhatsApp details for automated alerts and billing."
      >
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold text-slate-700">Student Name *</label>
              <input
                {...register("name", { required: "Student name is required" })}
                placeholder="e.g. Aarav Sharma"
                className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-teal-500"
              />
              {errors.name && <p className="mt-1 text-xs text-rose-600">{errors.name.message}</p>}
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700">Parent Name *</label>
              <input
                {...register("parentName", { required: "Parent name is required" })}
                placeholder="e.g. Vikram Sharma"
                className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-teal-500"
              />
              {errors.parentName && (
                <p className="mt-1 text-xs text-rose-600">{errors.parentName.message}</p>
              )}
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold text-slate-700">
                Parent WhatsApp Number *
              </label>
              <input
                {...register("parentPhone", {
                  required: "WhatsApp number is required",
                  pattern: { value: /^[6-9]\d{9}$/, message: "Enter 10-digit Indian mobile" },
                })}
                placeholder="9820411234"
                className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-teal-500"
              />
              {errors.parentPhone && (
                <p className="mt-1 text-xs text-rose-600">{errors.parentPhone.message}</p>
              )}
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <label className="block text-xs font-semibold text-slate-700">
                  Assigned Batch (Year-wise) *
                </label>
                {batchYears.length > 0 && (
                  <select
                    value={modalBatchYear}
                    onChange={(e) => handleModalBatchYearChange(e.target.value)}
                    aria-label="Batch Year"
                    className="rounded-lg border border-slate-200 bg-slate-50 px-2 py-1 text-xs font-semibold text-navy-900 outline-none focus:border-teal-500"
                  >
                    <option value="all">All Years</option>
                    {batchYears.map((yr) => (
                      <option key={yr} value={yr}>
                        {yr} Year
                      </option>
                    ))}
                  </select>
                )}
              </div>
              <select
                {...register("batchId", {
                  required: "Please create & select a batch first",
                  onChange: (e) => {
                    const b = batches.find((item) => item.id === e.target.value);
                    if (b && !editingStudent) setValue("monthlyFee", b.defaultFee);
                  },
                })}
                className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-teal-500"
              >
                {modalBatches.length === 0 ? (
                  <option value="">No batches found — create a batch first</option>
                ) : (
                  modalBatchesByYear.map(([yr, yearBatches]) => (
                    <optgroup key={yr} label={`${yr} Batches`}>
                      {yearBatches.map((b) => (
                        <option key={b.id} value={b.id}>
                          {formatBatchLabel(b, activeYear)}
                        </option>
                      ))}
                    </optgroup>
                  ))
                )}
              </select>
              {errors.batchId && (
                <p className="mt-1 text-xs text-rose-600">{errors.batchId.message}</p>
              )}
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold text-slate-700">Monthly Fee (₹) *</label>
              <input
                type="number"
                {...register("monthlyFee", {
                  required: "Fee is required",
                  min: { value: 100, message: "Minimum ₹100" },
                })}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-teal-500"
              />
              {errors.monthlyFee && (
                <p className="mt-1 text-xs text-rose-600">{errors.monthlyFee.message}</p>
              )}
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700">
                Billing Date (1–28) *
              </label>
              <input
                type="number"
                min={1}
                max={28}
                {...register("billingDate", {
                  required: "Billing date is required",
                  min: { value: 1, message: "Between 1 and 28" },
                  max: { value: 28, message: "Between 1 and 28" },
                })}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-teal-500"
              />
              {errors.billingDate && (
                <p className="mt-1 text-xs text-rose-600">{errors.billingDate.message}</p>
              )}
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold text-slate-700">AutoPay Status</label>
              <select
                {...register("autoPayStatus")}
                className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-teal-500"
              >
                <option value="Active">Active</option>
                <option value="Pending">Pending</option>
                <option value="Not Set">Not Set</option>
                <option value="Failed">Failed</option>
                <option value="Cancelled">Cancelled</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700">Payment Status</label>
              <select
                {...register("paymentStatus")}
                className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-teal-500"
              >
                <option value="Paid">Paid</option>
                <option value="Pending">Pending</option>
                <option value="Overdue">Overdue</option>
                <option value="Failed">Failed</option>
              </select>
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 border-t border-slate-100 pt-4">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-xl bg-teal-600 px-5 py-2 text-sm font-semibold text-white shadow-sm hover:bg-teal-700"
            >
              {editingStudent ? "Save Changes" : "Add Student"}
            </button>
          </div>
        </form>
      </Modal>

      {/* View Student Modal */}
      <Modal
        open={viewingStudent !== null}
        onClose={() => setViewingStudent(null)}
        title="Student Profile"
        size="md"
      >
        {viewingStudent && (() => {
          const modalStats = computeStudentAttendanceStats(viewingStudent.id, attendance, {
            monthKey: attendanceMonth,
          });
          return (
            <div className="space-y-5">
              <div className="flex items-center gap-4">
                <div className="flex h-14 w-14 items-center justify-center rounded-full bg-teal-100 text-lg font-bold text-teal-800">
                  {getInitials(viewingStudent.name)}
                </div>
                <div>
                  <h4 className="text-lg font-bold text-navy-900">{viewingStudent.name}</h4>
                  <p className="text-sm text-slate-500">{getBatchName(viewingStudent.batchId)}</p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4 rounded-xl border border-slate-200 bg-slate-50/60 p-4 text-sm">
                <div>
                  <p className="text-xs text-slate-500">Parent Name</p>
                  <p className="font-semibold text-navy-900">{viewingStudent.parentName}</p>
                </div>
                <div>
                  <p className="text-xs text-slate-500">WhatsApp Number</p>
                  <p className="font-semibold text-navy-900">+91 {viewingStudent.parentPhone}</p>
                </div>
                <div>
                  <p className="text-xs text-slate-500">Monthly Tuition Fee</p>
                  <p className="font-semibold text-navy-900 tabular-nums">
                    {formatINR(viewingStudent.monthlyFee)}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-slate-500">Billing Date</p>
                  <p className="font-semibold text-navy-900">
                    {formatOrdinalDay(viewingStudent.billingDate)} of every month
                  </p>
                </div>
                <div>
                  <p className="text-xs text-slate-500">AutoPay Status</p>
                  <div className="mt-1">
                    <StatusBadge
                      label={viewingStudent.autoPayStatus}
                      tone={getAutoPayTone(viewingStudent.autoPayStatus)}
                    />
                  </div>
                </div>
                <div>
                  <p className="text-xs text-slate-500">Joined On</p>
                  <p className="font-semibold text-navy-900">
                    {formatIndianDate(viewingStudent.joinedDate)}
                  </p>
                </div>
              </div>

              {/* Monthly Attendance Summary */}
              <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
                    Monthly Attendance Summary
                  </p>
                  <select
                    value={attendanceMonth}
                    onChange={(e) => setAttendanceMonth(e.target.value)}
                    className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-semibold text-navy-900 outline-none"
                  >
                    {availableMonths.map((key) => (
                      <option key={key} value={key}>
                        {formatMonthLabel(key)}
                      </option>
                    ))}
                    <option value="all">All Months</option>
                  </select>
                </div>
                <div className="grid grid-cols-4 gap-2 text-center tabular-nums">
                  <div className="rounded-lg bg-slate-50 p-2.5">
                    <p className="text-[11px] text-slate-500">Total Classes</p>
                    <p className="mt-0.5 text-base font-bold text-navy-900">{modalStats.total}</p>
                  </div>
                  <div className="rounded-lg bg-emerald-50/70 p-2.5">
                    <p className="text-[11px] text-emerald-700">Attended</p>
                    <p className="mt-0.5 text-base font-bold text-emerald-700">{modalStats.attended}</p>
                  </div>
                  <div className="rounded-lg bg-rose-50/70 p-2.5">
                    <p className="text-[11px] text-rose-700">Absent</p>
                    <p className="mt-0.5 text-base font-bold text-rose-600">{modalStats.absent}</p>
                  </div>
                  <div className="rounded-lg bg-teal-50/70 p-2.5">
                    <p className="text-[11px] text-teal-800">Attendance</p>
                    <p className="mt-0.5 text-base font-bold text-teal-700">
                      {modalStats.percentage !== null ? `${modalStats.percentage}%` : "—"}
                    </p>
                  </div>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                  <div
                    className={`h-full rounded-full ${getAttendanceBarColor(modalStats.percentage)}`}
                    style={{ width: `${modalStats.percentage ?? 0}%` }}
                  />
                </div>
              </div>

              <div className="flex items-center justify-between rounded-xl border border-teal-200 bg-teal-50/60 p-3.5">
                <div>
                  <p className="text-xs font-semibold text-teal-900">Parent Action Portal Link</p>
                  <p className="text-xs text-teal-700">/parent/{viewingStudent.slug}</p>
                </div>
                <Link
                  href={`/parent/${viewingStudent.slug}`}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-teal-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-teal-700"
                >
                  Open Portal
                  <ExternalLink className="h-3.5 w-3.5" />
                </Link>
              </div>
            </div>
          );
        })()}
      </Modal>

      {/* Delete Confirmation */}
      <ConfirmDialog
        open={deletingStudent !== null}
        onClose={() => setDeletingStudent(null)}
        onConfirm={() => {
          if (deletingStudent) {
            deleteStudent(deletingStudent.id);
            showToast({
              title: "Student removed",
              description: `${deletingStudent.name} has been deleted from your records.`,
              variant: "info",
            });
          }
        }}
        title="Delete Student"
        message={`Are you sure you want to delete ${deletingStudent?.name ?? "this student"}? Associated attendance and fee records will also be removed in this demo.`}
        confirmLabel="Delete Student"
        tone="danger"
      />
    </div>
  );
}
