"use client";

import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import {
  AdminPlatformSettings,
  AdminTeacher,
  AdminTransaction,
  AttendanceRecord,
  AttendanceStatus,
  AuthUser,
  Batch,
  InternalExam,
  InternalMarkEntry,
  MandateRecord,
  PaymentRecord,
  PlanId,
  Student,
  SubscriptionInvoice,
  SubscriptionPlan,
  TeacherSettings,
  TeacherSubscription,
  TimetableEntry,
  UserRole,
  Weekday,
  WhatsAppLog,
  WhatsAppMessageType,
} from "@/types";
import {
  INITIAL_ADMIN_SETTINGS,
  SUBSCRIPTION_PLANS,
} from "@/data/mockData";
import { apiFetch } from "@/lib/api";

export interface ToastItem {
  id: string;
  title: string;
  description?: string;
  variant?: "success" | "error" | "info" | "warning" | "whatsapp";
}

interface PersistedState {
  batches: Batch[];
  students: Student[];
  attendance: AttendanceRecord[];
  payments: PaymentRecord[];
  mandates: MandateRecord[];
  timetableEntries: TimetableEntry[];
  internalExams: InternalExam[];
  whatsappLogs: WhatsAppLog[];
  settings: TeacherSettings;
  subscription: TeacherSubscription;
  adminTeachers: AdminTeacher[];
  adminTransactions: AdminTransaction[];
  plans: SubscriptionPlan[];
  adminSettings: AdminPlatformSettings;
}

function getDefaultState(): PersistedState {
  const year = String(new Date().getFullYear());
  const billingMonth = new Date().toLocaleDateString("en-IN", {
    month: "long",
    year: "numeric",
  });
  return {
    batches: [],
    students: [],
    attendance: [],
    payments: [],
    mandates: [],
    timetableEntries: [],
    internalExams: [],
    whatsappLogs: [],
    settings: {
      teacherName: "",
      teacherPhotoUrl: "",
      email: "",
      phone: "",
      instituteName: "",
      instituteCity: "",
      instituteAddress: "",
      collegeCode: "",
      upiId: "",
      upiNumber: "",
      phonepeQrUrl: "",
      academicYear: year,
      currentBillingMonth: billingMonth,
      timetableMode: "manual",
      receiptPrefix: `RCPT-${year}`,
      autoSendAbsentAlerts: true,
      sendFeeRemindersDaysBefore: 3,
      autoSendPaymentReceipts: true,
      defaultBillingDate: 5,
      gracePeriodDays: 4,
    },
    subscription: {
      planId: "starter",
      status: "Trialing",
      renewalDate: "",
      whatsappUsedThisMonth: 0,
      billingHistory: [],
    },
    adminTeachers: [],
    adminTransactions: [],
    plans: SUBSCRIPTION_PLANS,
    adminSettings: INITIAL_ADMIN_SETTINGS,
  };
}

interface AppContextValue extends PersistedState {
  hydrated: boolean;
  authLoading: boolean;
  stateLoading: boolean;
  user: AuthUser | null;
  dbError: string | null;
  realtimeConnected: boolean;
  toasts: ToastItem[];
  showToast: (toast: Omit<ToastItem, "id">) => void;
  dismissToast: (id: string) => void;
  refreshState: () => Promise<void>;
  resetDemoData: () => Promise<void>;
  rolloverAcademicYear: (input: {
    targetYear: string;
    mode: "fresh" | "carry_forward";
    keepScheduleTemplates: boolean;
    startBillingMonth?: string;
  }) => Promise<boolean>;

  login: (input: {
    username: string;
    password: string;
    expectedRole?: UserRole;
  }) => Promise<AuthUser>;
  registerAccount: (input: {
    name: string;
    username: string;
    email?: string;
    phone?: string;
    password: string;
    instituteName: string;
    city?: string;
    role?: "teacher" | "principal";
    collegeCode?: string;
  }) => Promise<AuthUser>;
  logout: () => Promise<void>;

  addStudent: (input: Omit<Student, "id" | "slug" | "joinedDate">) => Promise<Student | null>;
  updateStudent: (id: string, patch: Partial<Student>) => Promise<void>;
  deleteStudent: (id: string) => Promise<void>;

  addBatch: (input: Omit<Batch, "id" | "createdAt">) => Promise<Batch | null>;
  updateBatch: (id: string, patch: Partial<Batch>) => Promise<void>;
  deleteBatch: (id: string) => Promise<void>;

  addTimetableEntries: (
    input: Omit<TimetableEntry, "id" | "day" | "createdAt"> & { days: Weekday[] }
  ) => Promise<TimetableEntry[] | null>;
  updateTimetableEntry: (
    id: string,
    patch: Partial<TimetableEntry>
  ) => Promise<TimetableEntry | null>;
  deleteTimetableEntry: (id: string) => Promise<boolean>;
  clearTimetableEntries: () => Promise<boolean>;
  importBatchesToTimetable: (
    replace?: boolean
  ) => Promise<{ entries: TimetableEntry[]; addedCount: number } | null>;

  submitBatchAttendance: (
    batchId: string,
    date: string,
    statuses: Record<string, AttendanceStatus>,
    alreadyNotifiedStudentIds?: string[]
  ) => Promise<{ presentCount: number; absentCount: number; sentLogs: WhatsAppLog[] }>;

  saveInternalExam: (input: {
    id?: string;
    batchId: string;
    semester?: string;
    examName: string;
    subject: string;
    maxMarks: number;
    passingMarks: number;
    examDate: string;
    marks: InternalMarkEntry[];
    publish?: boolean;
  }) => Promise<{ exam: InternalExam; sentLogs: WhatsAppLog[]; notifiedCount: number } | null>;
  resendInternalMarks: (
    examId: string
  ) => Promise<{ exam: InternalExam; sentLogs: WhatsAppLog[]; notifiedCount: number } | null>;
  deleteInternalExam: (examId: string) => Promise<boolean>;

  markPaymentPaid: (
    paymentId: string,
    method?: PaymentRecord["method"],
    transactionRef?: string
  ) => Promise<boolean>;
  sendFeeReminder: (studentId: string, amount: number) => Promise<void>;

  generateMandateLink: (
    studentId: string,
    monthlyAmount: number,
    billingDate: number
  ) => Promise<{ mandate: MandateRecord; portalPath: string } | null>;
  updateMandateStatus: (
    mandateId: string,
    status: MandateRecord["status"],
    upiHandle?: string
  ) => Promise<void>;

  sendWhatsAppSimulation: (
    studentId: string,
    messageType: WhatsAppMessageType,
    customContent?: string
  ) => Promise<WhatsAppLog | null>;

  updateSettings: (patch: Partial<TeacherSettings>) => Promise<boolean>;
  upgradeSubscription: (
    planId: PlanId,
    payment?: {
      utr?: string;
      payerUpi?: string;
      paymentMethod?: string;
      whatsappPhone?: string;
    }
  ) => Promise<{
    invoice: SubscriptionInvoice | null;
    whatsappSent: boolean;
  } | null>;
  toggleSubscriptionStatus: (status: TeacherSubscription["status"]) => Promise<void>;

  toggleAdminTeacherStatus: (teacherId: string) => Promise<void>;
  updatePlanDetails: (planId: PlanId, patch: Partial<SubscriptionPlan>) => Promise<void>;
  updateAdminSettings: (patch: Partial<AdminPlatformSettings>) => Promise<boolean>;
  updateAdminCredentials: (input: {
    currentPassword: string;
    newUsername?: string;
    newPassword?: string;
  }) => Promise<boolean>;
}

const AppContext = createContext<AppContextValue | undefined>(undefined);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<PersistedState>(getDefaultState);
  const [hydrated, setHydrated] = useState(false);
  const [authLoading, setAuthLoading] = useState(true);
  const [stateLoading, setStateLoading] = useState(false);
  const [user, setUser] = useState<AuthUser | null>(null);
  const [dbError, setDbError] = useState<string | null>(null);
  const [realtimeConnected, setRealtimeConnected] = useState(false);
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const showToast = useCallback((toast: Omit<ToastItem, "id">) => {
    const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev, { ...toast, id }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4200);
  }, []);

  const reportError = useCallback(
    (err: unknown, fallbackTitle = "Action failed") => {
      const message = err instanceof Error ? err.message : "Unexpected error";
      showToast({ title: fallbackTitle, description: message, variant: "error" });
    },
    [showToast]
  );

  const refreshState = useCallback(async () => {
    setStateLoading(true);
    try {
      const data = await apiFetch<PersistedState>("/api/state");
      setState((prev) => ({ ...prev, ...data }));
      setDbError(null);
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Unable to load workspace from MongoDB Atlas";
      setDbError(msg);
    } finally {
      setStateLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;

    async function bootstrap() {
      try {
        const plansPromise = apiFetch<{ plans: SubscriptionPlan[] }>("/api/plans").catch(
          () => null
        );
        const mePromise = apiFetch<{ user: AuthUser | null }>("/api/auth/me").catch(() => ({
          user: null,
        }));

        const [plansRes, meRes] = await Promise.all([plansPromise, mePromise]);
        if (!active) return;

        if (plansRes?.plans?.length) {
          setState((prev) => ({ ...prev, plans: plansRes.plans }));
        }

        setUser(meRes.user);
        if (meRes.user && meRes.user.role !== "principal") {
          await refreshState();
        }
      } finally {
        if (active) {
          setAuthLoading(false);
          setHydrated(true);
        }
      }
    }

    bootstrap();
    return () => {
      active = false;
    };
  }, [refreshState]);

  useEffect(() => {
    if (!user || user.role === "principal" || typeof EventSource === "undefined") {
      setRealtimeConnected(false);
      return;
    }

    const source = new EventSource("/api/payments/stream");

    const onConnected = () => setRealtimeConnected(true);
    const onPayment = (event: MessageEvent) => {
      try {
        const data = JSON.parse(event.data) as {
          studentId?: string;
          payment?: PaymentRecord;
          student?: Student | null;
          log?: WhatsAppLog | null;
        };
        const incoming = data.payment;
        if (!incoming) return;

        let studentName = data.student?.name ?? "Student";
        setState((prev) => {
          const matchedStudent = prev.students.find((s) => s.id === incoming.studentId);
          if (matchedStudent) studentName = matchedStudent.name;
          const exists = prev.payments.some((p) => p.id === incoming.id);
          const incomingLog = data.log;
          const logAlreadyExists = incomingLog
            ? prev.whatsappLogs.some((w) => w.id === incomingLog.id)
            : true;
          return {
            ...prev,
            payments: exists
              ? prev.payments.map((p) => (p.id === incoming.id ? incoming : p))
              : [incoming, ...prev.payments],
            students: prev.students.map((s) =>
              s.id === incoming.studentId
                ? { ...s, paymentStatus: data.student?.paymentStatus ?? incoming.status }
                : s
            ),
            whatsappLogs:
              incomingLog && !logAlreadyExists
                ? [incomingLog, ...prev.whatsappLogs]
                : prev.whatsappLogs,
            subscription:
              incomingLog && !logAlreadyExists
                ? {
                    ...prev.subscription,
                    whatsappUsedThisMonth: prev.subscription.whatsappUsedThisMonth + 1,
                  }
                : prev.subscription,
          };
        });

        if (incoming.status === "Paid") {
          showToast({
            title: "Real-time UPI Payment Received!",
            description: `${studentName} • ${incoming.method} (${incoming.transactionRef ?? incoming.receiptNo})`,
            variant: "success",
          });
        }
      } catch {
      }
    };

    source.addEventListener("connected", onConnected);
    source.addEventListener("payment", onPayment);
    source.onerror = () => {
      setRealtimeConnected(false);
    };

    return () => {
      setRealtimeConnected(false);
      source.removeEventListener("connected", onConnected);
      source.removeEventListener("payment", onPayment);
      source.close();
    };
  }, [user, showToast]);

  const login = useCallback(
    async (input: { username: string; password: string; expectedRole?: UserRole }) => {
      const res = await apiFetch<{ user: AuthUser }>("/api/auth/login", {
        method: "POST",
        body: JSON.stringify(input),
      });
      setUser(res.user);
      setDbError(null);
      if (res.user.role !== "principal") {
        await refreshState();
      }
      return res.user;
    },
    [refreshState]
  );

  const registerAccount = useCallback(
    async (input: {
      name: string;
      username: string;
      email?: string;
      phone?: string;
      password: string;
      instituteName: string;
      city?: string;
      role?: "teacher" | "principal";
      collegeCode?: string;
    }) => {
      const res = await apiFetch<{ user: AuthUser }>("/api/auth/register", {
        method: "POST",
        body: JSON.stringify(input),
      });
      setUser(null);
      setDbError(null);
      return res.user;
    },
    []
  );

  const logout = useCallback(async () => {
    try {
      await apiFetch("/api/auth/logout", { method: "POST" });
    } catch {
    }
    setUser(null);
    setState(getDefaultState());
  }, []);

  const resetDemoData = useCallback(async () => {
    try {
      const data = await apiFetch<PersistedState>("/api/reset", { method: "POST" });
      setState((prev) => ({ ...prev, ...data }));
      setDbError(null);
      showToast({
        title: "Database reset",
        description: "MongoDB Atlas demo records restored to defaults.",
        variant: "info",
      });
    } catch (err) {
      reportError(err, "Failed to reset demo data");
    }
  }, [showToast, reportError]);

  const rolloverAcademicYear = useCallback(
    async (input: {
      targetYear: string;
      mode: "fresh" | "carry_forward";
      keepScheduleTemplates: boolean;
      startBillingMonth?: string;
    }): Promise<boolean> => {
      try {
        const data = await apiFetch<PersistedState>("/api/rollover", {
          method: "POST",
          body: JSON.stringify(input),
        });
        setState((prev) => ({ ...prev, ...data }));
        setDbError(null);
        return true;
      } catch (err) {
        reportError(err, "Could not complete new-year rollover");
        return false;
      }
    },
    [reportError]
  );

  const addStudent = useCallback(
    async (input: Omit<Student, "id" | "slug" | "joinedDate">): Promise<Student | null> => {
      try {
        const res = await apiFetch<{
          student: Student;
          payment: PaymentRecord;
          mandate: MandateRecord | null;
        }>("/api/students", {
          method: "POST",
          body: JSON.stringify(input),
        });
        setState((prev) => ({
          ...prev,
          students: [res.student, ...prev.students],
          payments: [res.payment, ...prev.payments],
          mandates: res.mandate ? [res.mandate, ...prev.mandates] : prev.mandates,
        }));
        return res.student;
      } catch (err) {
        reportError(err, "Could not add student");
        return null;
      }
    },
    [reportError]
  );

  const updateStudent = useCallback(
    async (id: string, patch: Partial<Student>) => {
      try {
        const res = await apiFetch<{ student: Student }>(`/api/students/${id}`, {
          method: "PATCH",
          body: JSON.stringify(patch),
        });
        setState((prev) => ({
          ...prev,
          students: prev.students.map((s) => (s.id === id ? res.student : s)),
        }));
      } catch (err) {
        reportError(err, "Could not update student");
      }
    },
    [reportError]
  );

  const deleteStudent = useCallback(
    async (id: string) => {
      try {
        await apiFetch(`/api/students/${id}`, { method: "DELETE" });
        setState((prev) => ({
          ...prev,
          students: prev.students.filter((s) => s.id !== id),
          attendance: prev.attendance.filter((a) => a.studentId !== id),
          payments: prev.payments.filter((p) => p.studentId !== id),
          mandates: prev.mandates.filter((m) => m.studentId !== id),
        }));
      } catch (err) {
        reportError(err, "Could not delete student");
      }
    },
    [reportError]
  );

  const addBatch = useCallback(
    async (input: Omit<Batch, "id" | "createdAt">): Promise<Batch | null> => {
      try {
        const res = await apiFetch<{ batch: Batch }>("/api/batches", {
          method: "POST",
          body: JSON.stringify(input),
        });
        setState((prev) => ({
          ...prev,
          batches: [res.batch, ...prev.batches],
        }));
        return res.batch;
      } catch (err) {
        reportError(err, "Could not create batch");
        return null;
      }
    },
    [reportError]
  );

  const updateBatch = useCallback(
    async (id: string, patch: Partial<Batch>) => {
      try {
        const res = await apiFetch<{ batch: Batch }>(`/api/batches/${id}`, {
          method: "PATCH",
          body: JSON.stringify(patch),
        });
        setState((prev) => ({
          ...prev,
          batches: prev.batches.map((b) => (b.id === id ? res.batch : b)),
        }));
      } catch (err) {
        reportError(err, "Could not update batch");
      }
    },
    [reportError]
  );

  const deleteBatch = useCallback(
    async (id: string) => {
      try {
        await apiFetch(`/api/batches/${id}`, { method: "DELETE" });
        setState((prev) => ({
          ...prev,
          batches: prev.batches.filter((b) => b.id !== id),
        }));
      } catch (err) {
        reportError(err, "Could not delete batch");
      }
    },
    [reportError]
  );

  const addTimetableEntries = useCallback(
    async (
      input: Omit<TimetableEntry, "id" | "day" | "createdAt"> & { days: Weekday[] }
    ): Promise<TimetableEntry[] | null> => {
      try {
        const res = await apiFetch<{ entries: TimetableEntry[] }>("/api/timetable", {
          method: "POST",
          body: JSON.stringify(input),
        });
        setState((prev) => ({
          ...prev,
          timetableEntries: [...prev.timetableEntries, ...res.entries],
        }));
        return res.entries;
      } catch (err) {
        reportError(err, "Could not add timetable slot");
        return null;
      }
    },
    [reportError]
  );

  const updateTimetableEntry = useCallback(
    async (id: string, patch: Partial<TimetableEntry>): Promise<TimetableEntry | null> => {
      try {
        const res = await apiFetch<{ entry: TimetableEntry }>(`/api/timetable/${id}`, {
          method: "PATCH",
          body: JSON.stringify(patch),
        });
        setState((prev) => ({
          ...prev,
          timetableEntries: prev.timetableEntries.map((item) =>
            item.id === id ? res.entry : item
          ),
        }));
        return res.entry;
      } catch (err) {
        reportError(err, "Could not update timetable slot");
        return null;
      }
    },
    [reportError]
  );

  const deleteTimetableEntry = useCallback(
    async (id: string): Promise<boolean> => {
      try {
        await apiFetch(`/api/timetable/${id}`, { method: "DELETE" });
        setState((prev) => ({
          ...prev,
          timetableEntries: prev.timetableEntries.filter((item) => item.id !== id),
        }));
        return true;
      } catch (err) {
        reportError(err, "Could not delete timetable slot");
        return false;
      }
    },
    [reportError]
  );

  const clearTimetableEntries = useCallback(async (): Promise<boolean> => {
    try {
      await apiFetch("/api/timetable", { method: "DELETE" });
      setState((prev) => ({
        ...prev,
        timetableEntries: [],
      }));
      return true;
    } catch (err) {
      reportError(err, "Could not clear manual timetable");
      return false;
    }
  }, [reportError]);

  const importBatchesToTimetable = useCallback(
    async (
      replace = false
    ): Promise<{ entries: TimetableEntry[]; addedCount: number } | null> => {
      try {
        const res = await apiFetch<{ entries: TimetableEntry[]; addedCount: number }>(
          "/api/timetable/import-batches",
          {
            method: "POST",
            body: JSON.stringify({ replace }),
          }
        );
        setState((prev) => ({
          ...prev,
          timetableEntries: res.entries,
        }));
        return res;
      } catch (err) {
        reportError(err, "Could not import batches into timetable");
        return null;
      }
    },
    [reportError]
  );

  const submitBatchAttendance = useCallback(
    async (
      batchId: string,
      date: string,
      statuses: Record<string, AttendanceStatus>,
      alreadyNotifiedStudentIds?: string[]
    ) => {
      try {
        const res = await apiFetch<{
          records: AttendanceRecord[];
          presentCount: number;
          absentCount: number;
          sentLogs: WhatsAppLog[];
          whatsappUsedThisMonth: number;
        }>("/api/attendance", {
          method: "POST",
          body: JSON.stringify({ batchId, date, statuses, alreadyNotifiedStudentIds }),
        });

        setState((prev) => {
          const filteredAttendance = prev.attendance.filter(
            (a) => !(a.batchId === batchId && a.date === date)
          );
          return {
            ...prev,
            attendance: [...res.records, ...filteredAttendance],
            whatsappLogs: [...res.sentLogs, ...prev.whatsappLogs],
            subscription: {
              ...prev.subscription,
              whatsappUsedThisMonth: res.whatsappUsedThisMonth,
            },
          };
        });

        return {
          presentCount: res.presentCount,
          absentCount: res.absentCount,
          sentLogs: res.sentLogs,
        };
      } catch (err) {
        reportError(err, "Failed to submit attendance");
        return { presentCount: 0, absentCount: 0, sentLogs: [] };
      }
    },
    [reportError]
  );

  const markPaymentPaid = useCallback(
    async (
      paymentId: string,
      method: PaymentRecord["method"] = "UPI Manual",
      transactionRef?: string
    ) => {
      try {
        const res = await apiFetch<{ payment: PaymentRecord; log: WhatsAppLog | null }>(
          `/api/payments/${paymentId}/mark-paid`,
          {
            method: "POST",
            body: JSON.stringify({ method, transactionRef }),
          }
        );

        setState((prev) => ({
          ...prev,
          payments: prev.payments.map((p) => (p.id === paymentId ? res.payment : p)),
          students: prev.students.map((s) =>
            s.id === res.payment.studentId ? { ...s, paymentStatus: "Paid" } : s
          ),
          whatsappLogs: res.log ? [res.log, ...prev.whatsappLogs] : prev.whatsappLogs,
            subscription: res.log
              ? {
                  ...prev.subscription,
                  whatsappUsedThisMonth: prev.subscription.whatsappUsedThisMonth + 1,
                }
              : prev.subscription,
        }));
        if (res.log?.provider === "meta-cloud" && res.log.status === "Sent") {
          showToast({
            title: "WhatsApp receipt sent automatically!",
            description: `Receipt #${res.payment.receiptNo} delivered to ${res.log.parentName} (+91 ${res.log.parentPhone}).`,
            variant: "whatsapp",
          });
        } else if (res.log?.status === "Failed") {
          showToast({
            title: "WhatsApp auto-receipt failed",
            description: res.log.errorDetail ?? "Check Meta WhatsApp credentials in backend/.env.",
            variant: "warning",
          });
        }
        return true;
      } catch (err) {
        reportError(err, "Could not mark payment as paid");
        return false;
      }
    },
    [reportError, showToast]
  );

  const sendFeeReminder = useCallback(
    async (studentId: string, amount: number) => {
      try {
        const res = await apiFetch<{ log: WhatsAppLog; whatsappUsedThisMonth: number }>(
          "/api/payments/remind",
          {
            method: "POST",
            body: JSON.stringify({ studentId, amount }),
          }
        );
        setState((prev) => ({
          ...prev,
          whatsappLogs: [res.log, ...prev.whatsappLogs],
          subscription: {
            ...prev.subscription,
            whatsappUsedThisMonth: res.whatsappUsedThisMonth,
          },
        }));
      } catch (err) {
        reportError(err, "Could not send reminder");
      }
    },
    [reportError]
  );

  const generateMandateLink = useCallback(
    async (studentId: string, monthlyAmount: number, billingDate: number) => {
      try {
        const res = await apiFetch<{
          mandate: MandateRecord;
          portalPath: string;
          log: WhatsAppLog;
        }>("/api/mandates/generate", {
          method: "POST",
          body: JSON.stringify({ studentId, monthlyAmount, billingDate }),
        });

        setState((prev) => {
          const exists = prev.mandates.some((m) => m.studentId === studentId);
          return {
            ...prev,
            mandates: exists
              ? prev.mandates.map((m) => (m.studentId === studentId ? res.mandate : m))
              : [res.mandate, ...prev.mandates],
            students: prev.students.map((s) =>
              s.id === studentId
                ? {
                    ...s,
                    autoPayStatus: "Pending",
                    mandateId: res.mandate.mandateId,
                    monthlyFee: monthlyAmount,
                    billingDate,
                  }
                : s
            ),
            whatsappLogs: [res.log, ...prev.whatsappLogs],
          };
        });

        return { mandate: res.mandate, portalPath: res.portalPath };
      } catch (err) {
        reportError(err, "Failed to generate AutoPay link");
        return null;
      }
    },
    [reportError]
  );

  const updateMandateStatus = useCallback(
    async (mandateId: string, status: MandateRecord["status"], upiHandle?: string) => {
      try {
        const res = await apiFetch<{ mandate: MandateRecord }>(`/api/mandates/${mandateId}`, {
          method: "PATCH",
          body: JSON.stringify({ status, upiHandle }),
        });
        setState((prev) => ({
          ...prev,
          mandates: prev.mandates.map((m) => (m.id === mandateId ? res.mandate : m)),
          students: prev.students.map((s) =>
            s.id === res.mandate.studentId ? { ...s, autoPayStatus: status } : s
          ),
        }));
      } catch (err) {
        reportError(err, "Could not update mandate");
      }
    },
    [reportError]
  );

  const sendWhatsAppSimulation = useCallback(
    async (
      studentId: string,
      messageType: WhatsAppMessageType,
      customContent?: string
    ): Promise<WhatsAppLog | null> => {
      try {
        const res = await apiFetch<{ log: WhatsAppLog; whatsappUsedThisMonth: number }>(
          "/api/whatsapp/send",
          {
            method: "POST",
            body: JSON.stringify({ studentId, messageType, customContent }),
          }
        );
        setState((prev) => ({
          ...prev,
          whatsappLogs: [res.log, ...prev.whatsappLogs],
          subscription: {
            ...prev.subscription,
            whatsappUsedThisMonth: res.whatsappUsedThisMonth,
          },
        }));
        return res.log;
      } catch (err) {
        reportError(err, "Could not send WhatsApp alert");
        return null;
      }
    },
    [reportError]
  );

  const updateSettings = useCallback(
    async (patch: Partial<TeacherSettings>) => {
      try {
        const res = await apiFetch<{ settings: TeacherSettings }>("/api/settings", {
          method: "PATCH",
          body: JSON.stringify(patch),
        });
        setState((prev) => ({ ...prev, settings: res.settings }));
        return true;
      } catch (err) {
        reportError(err, "Could not save settings");
        return false;
      }
    },
    [reportError]
  );

  const upgradeSubscription = useCallback(
    async (
      planId: PlanId,
      payment?: {
        utr?: string;
        payerUpi?: string;
        paymentMethod?: string;
        whatsappPhone?: string;
      }
    ) => {
      try {
        const res = await apiFetch<{
          subscription: TeacherSubscription;
          invoice?: SubscriptionInvoice | null;
          transaction?: AdminTransaction | null;
          whatsappLog?: WhatsAppLog | null;
        }>("/api/subscription", {
          method: "POST",
          body: JSON.stringify({ planId, ...(payment ?? {}) }),
        });
        setState((prev) => ({
          ...prev,
          subscription: res.subscription,
          adminTransactions: res.transaction
            ? [res.transaction, ...prev.adminTransactions]
            : prev.adminTransactions,
          whatsappLogs: res.whatsappLog
            ? [res.whatsappLog, ...prev.whatsappLogs]
            : prev.whatsappLogs,
        }));
        return {
          invoice: res.invoice ?? res.subscription.billingHistory[0] ?? null,
          whatsappSent: Boolean(res.whatsappLog),
        };
      } catch (err) {
        reportError(err, "Could not complete subscription payment");
        return null;
      }
    },
    [reportError]
  );

  const toggleSubscriptionStatus = useCallback(
    async (status: TeacherSubscription["status"]) => {
      try {
        const res = await apiFetch<{ subscription: TeacherSubscription }>("/api/subscription", {
          method: "POST",
          body: JSON.stringify({ status }),
        });
        setState((prev) => ({ ...prev, subscription: res.subscription }));
      } catch (err) {
        reportError(err, "Could not update subscription status");
      }
    },
    [reportError]
  );

  const toggleAdminTeacherStatus = useCallback(
    async (teacherId: string) => {
      try {
        const res = await apiFetch<{ teacher: AdminTeacher }>(
          `/api/admin/teachers/${teacherId}`,
          { method: "PATCH" }
        );
        setState((prev) => ({
          ...prev,
          adminTeachers: prev.adminTeachers.map((t) => (t.id === teacherId ? res.teacher : t)),
        }));
      } catch (err) {
        reportError(err, "Could not update teacher status");
      }
    },
    [reportError]
  );

  const updatePlanDetails = useCallback(
    async (planId: PlanId, patch: Partial<SubscriptionPlan>) => {
      try {
        const res = await apiFetch<{ plan: SubscriptionPlan }>(`/api/admin/plans/${planId}`, {
          method: "PATCH",
          body: JSON.stringify(patch),
        });
        setState((prev) => ({
          ...prev,
          plans: prev.plans.map((p) => (p.id === planId ? res.plan : p)),
        }));
      } catch (err) {
        reportError(err, "Could not update plan");
      }
    },
    [reportError]
  );

  const updateAdminSettings = useCallback(
    async (patch: Partial<AdminPlatformSettings>) => {
      try {
        const res = await apiFetch<{ adminSettings: AdminPlatformSettings }>(
          "/api/admin/settings",
          {
            method: "PATCH",
            body: JSON.stringify(patch),
          }
        );
        setState((prev) => ({ ...prev, adminSettings: res.adminSettings }));
        return true;
      } catch (err) {
        reportError(err, "Could not update platform settings");
        return false;
      }
    },
    [reportError]
  );

  const updateAdminCredentials = useCallback(
    async (input: {
      currentPassword: string;
      newUsername?: string;
      newPassword?: string;
    }) => {
      try {
        const res = await apiFetch<{ user: AuthUser }>("/api/admin/credentials", {
          method: "PATCH",
          body: JSON.stringify(input),
        });
        setUser(res.user);
        return true;
      } catch (err) {
        reportError(err, "Could not update App Creator login");
        return false;
      }
    },
    [reportError]
  );

  const saveInternalExam = useCallback(
    async (input: {
      id?: string;
      batchId: string;
      semester?: string;
      examName: string;
      subject: string;
      maxMarks: number;
      passingMarks: number;
      examDate: string;
      marks: InternalMarkEntry[];
      publish?: boolean;
    }) => {
      try {
        const res = await apiFetch<{
          exam: InternalExam;
          sentLogs: WhatsAppLog[];
          notifiedCount: number;
          whatsappUsedThisMonth?: number;
        }>("/api/internal-marks", {
          method: "POST",
          body: JSON.stringify(input),
        });
        setState((prev) => {
          const exists = prev.internalExams.some((e) => e.id === res.exam.id);
          return {
            ...prev,
            internalExams: exists
              ? prev.internalExams.map((e) => (e.id === res.exam.id ? res.exam : e))
              : [res.exam, ...prev.internalExams],
            whatsappLogs:
              res.sentLogs?.length > 0
                ? [...res.sentLogs, ...prev.whatsappLogs]
                : prev.whatsappLogs,
            subscription:
              typeof res.whatsappUsedThisMonth === "number"
                ? { ...prev.subscription, whatsappUsedThisMonth: res.whatsappUsedThisMonth }
                : prev.subscription,
          };
        });
        return {
          exam: res.exam,
          sentLogs: res.sentLogs ?? [],
          notifiedCount: res.notifiedCount ?? 0,
        };
      } catch (err) {
        reportError(err, "Could not save internal marks");
        return null;
      }
    },
    [reportError]
  );

  const resendInternalMarks = useCallback(
    async (examId: string) => {
      try {
        const res = await apiFetch<{
          exam: InternalExam;
          sentLogs: WhatsAppLog[];
          notifiedCount: number;
          whatsappUsedThisMonth?: number;
        }>(`/api/internal-marks/${examId}/notify`, {
          method: "POST",
        });
        setState((prev) => ({
          ...prev,
          internalExams: prev.internalExams.map((e) => (e.id === res.exam.id ? res.exam : e)),
          whatsappLogs:
            res.sentLogs?.length > 0
              ? [...res.sentLogs, ...prev.whatsappLogs]
              : prev.whatsappLogs,
          subscription:
            typeof res.whatsappUsedThisMonth === "number"
              ? { ...prev.subscription, whatsappUsedThisMonth: res.whatsappUsedThisMonth }
              : prev.subscription,
        }));
        return {
          exam: res.exam,
          sentLogs: res.sentLogs ?? [],
          notifiedCount: res.notifiedCount ?? 0,
        };
      } catch (err) {
        reportError(err, "Could not send internal marks notifications");
        return null;
      }
    },
    [reportError]
  );

  const deleteInternalExam = useCallback(
    async (examId: string) => {
      try {
        await apiFetch<{ ok: boolean }>(`/api/internal-marks/${examId}`, {
          method: "DELETE",
        });
        setState((prev) => ({
          ...prev,
          internalExams: prev.internalExams.filter((e) => e.id !== examId),
        }));
        return true;
      } catch (err) {
        reportError(err, "Could not delete internal exam");
        return false;
      }
    },
    [reportError]
  );

  return (
    <AppContext.Provider
      value={{
        ...state,
        hydrated,
        authLoading,
        stateLoading,
        user,
        dbError,
        realtimeConnected,
        toasts,
        showToast,
        dismissToast,
        refreshState,
        resetDemoData,
        rolloverAcademicYear,
        login,
        registerAccount,
        logout,
        addStudent,
        updateStudent,
        deleteStudent,
        addBatch,
        updateBatch,
        deleteBatch,
        addTimetableEntries,
        updateTimetableEntry,
        deleteTimetableEntry,
        clearTimetableEntries,
        importBatchesToTimetable,
        submitBatchAttendance,
        markPaymentPaid,
        sendFeeReminder,
        generateMandateLink,
        updateMandateStatus,
        sendWhatsAppSimulation,
        updateSettings,
        upgradeSubscription,
        toggleSubscriptionStatus,
        toggleAdminTeacherStatus,
        updatePlanDetails,
        updateAdminSettings,
        updateAdminCredentials,
        saveInternalExam,
        resendInternalMarks,
        deleteInternalExam,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) {
    throw new Error("useApp must be used inside AppProvider");
  }
  return ctx;
}
