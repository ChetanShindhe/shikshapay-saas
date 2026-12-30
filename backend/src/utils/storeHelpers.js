import { INITIAL_ADMIN_SETTINGS, SUBSCRIPTION_PLANS } from "../data/seedData.js";
import {
  AdminTeacherModel,
  AdminTransactionModel,
  AppConfigModel,
  AttendanceModel,
  BatchModel,
  InternalExamModel,
  MandateModel,
  PaymentModel,
  PlanModel,
  StudentModel,
  TimetableEntryModel,
  UserModel,
  WhatsAppLogModel,
  stripMongoIds,
} from "../models/index.js";
import { getDefaultBillingMonth } from "./format.js";
import { ensureDatabaseSeeded } from "./seed.js";

export function getWorkspaceOwnerId(user) {
  return user?.id || "";
}

export function buildOwnerFilter(ownerId) {
  return { ownerId };
}

export function getTeacherSettingsKey(ownerId) {
  return `teacher_settings:${ownerId}`;
}

export function getTeacherSubscriptionKey(ownerId) {
  return `teacher_subscription:${ownerId}`;
}

export function buildDefaultTeacherSettings(user) {
  const activeYear = String(new Date().getFullYear());
  const billingMonth = getDefaultBillingMonth(activeYear);
  const name = user?.name || "";
  const instituteName = user?.instituteName || (name ? `${name} Classes` : "");

  return {
    teacherName: name,
    teacherPhotoUrl: "",
    email: user?.email || "",
    phone: user?.phone || "",
    instituteName,
    instituteCity: user?.city || "",
    instituteAddress: "",
    collegeCode: user?.collegeCode || "",
    upiId: "",
    upiNumber: "",
    phonepeQrUrl: "",
    academicYear: activeYear,
    currentBillingMonth: billingMonth,
    timetableMode: "manual",
    receiptPrefix: `RCPT-${activeYear}`,
    autoSendAbsentAlerts: true,
    sendFeeRemindersDaysBefore: 3,
    autoSendPaymentReceipts: true,
    defaultBillingDate: 5,
    gracePeriodDays: 4,
  };
}

export function buildDefaultTeacherSubscription() {
  const renewal = new Date();
  renewal.setDate(renewal.getDate() + 14);
  return {
    planId: "starter",
    status: "Trialing",
    renewalDate: renewal.toISOString().slice(0, 10),
    whatsappUsedThisMonth: 0,
    billingHistory: [],
  };
}

export async function getConfigData(key, fallback) {
  const doc = await AppConfigModel.findOne({ key }).lean();
  if (!doc || !doc.data) return fallback;
  return doc.data;
}

export async function setConfigData(key, data) {
  const updated = await AppConfigModel.findOneAndUpdate(
    { key },
    { $set: { key, data } },
    { upsert: true, new: true }
  ).lean();
  return updated?.data ?? data;
}

export async function getTeacherSettings(userOrOwnerId) {
  const isUserObj = typeof userOrOwnerId === "object" && userOrOwnerId !== null;
  const ownerId = isUserObj ? getWorkspaceOwnerId(userOrOwnerId) : userOrOwnerId || "";

  if (!ownerId) {
    return buildDefaultTeacherSettings(null);
  }

  const key = getTeacherSettingsKey(ownerId);
  const existing = await AppConfigModel.findOne({ key }).lean();
  if (existing?.data) {
    return existing.data;
  }

  let resolvedUser = isUserObj ? userOrOwnerId : null;
  if (!resolvedUser) {
    resolvedUser = await UserModel.findOne({ id: ownerId }).lean();
  }
  return buildDefaultTeacherSettings(resolvedUser);
}

export async function getTeacherSubscription(ownerId = "") {
  if (!ownerId) {
    return buildDefaultTeacherSubscription();
  }
  const key = getTeacherSubscriptionKey(ownerId);
  const existing = await AppConfigModel.findOne({ key }).lean();
  if (existing?.data) {
    return existing.data;
  }
  return buildDefaultTeacherSubscription();
}

export async function incrementWhatsAppUsage(count, ownerId = "") {
  const current = await getTeacherSubscription(ownerId);
  if (count <= 0 || !ownerId) {
    return current.whatsappUsedThisMonth;
  }
  const nextCount = (current.whatsappUsedThisMonth ?? 0) + count;
  await setConfigData(getTeacherSubscriptionKey(ownerId), {
    ...current,
    whatsappUsedThisMonth: nextCount,
  });
  return nextCount;
}

export async function getFullWorkspaceState(user) {
  await ensureDatabaseSeeded();

  const ownerId = getWorkspaceOwnerId(user);
  const includeAdmin = user?.role === "admin";
  const ownerFilter = buildOwnerFilter(ownerId);

  const [
    batches,
    students,
    attendance,
    payments,
    mandates,
    timetableEntries,
    internalExams,
    whatsappLogs,
    dbPlans,
    settings,
    subscription,
    adminTeachers,
    adminTransactions,
    adminSettings,
  ] = await Promise.all([
    ownerId ? BatchModel.find(ownerFilter).sort({ createdAt: 1 }).lean() : Promise.resolve([]),
    ownerId ? StudentModel.find(ownerFilter).sort({ joinedDate: 1 }).lean() : Promise.resolve([]),
    ownerId ? AttendanceModel.find(ownerFilter).sort({ date: -1 }).lean() : Promise.resolve([]),
    ownerId ? PaymentModel.find(ownerFilter).sort({ paymentDate: -1 }).lean() : Promise.resolve([]),
    ownerId ? MandateModel.find(ownerFilter).sort({ createdAt: 1 }).lean() : Promise.resolve([]),
    ownerId ? TimetableEntryModel.find(ownerFilter).sort({ createdAt: 1 }).lean() : Promise.resolve([]),
    ownerId ? InternalExamModel.find(ownerFilter).sort({ examDate: -1, createdAt: -1 }).lean() : Promise.resolve([]),
    includeAdmin
      ? WhatsAppLogModel.find({}).sort({ timestamp: -1 }).lean()
      : ownerId
        ? WhatsAppLogModel.find(ownerFilter).sort({ timestamp: -1 }).lean()
        : Promise.resolve([]),
    PlanModel.find({}).sort({ price: 1 }).lean(),
    getTeacherSettings(user),
    getTeacherSubscription(ownerId),
    includeAdmin ? AdminTeacherModel.find({}).sort({ joinedDate: 1 }).lean() : Promise.resolve([]),
    includeAdmin ? AdminTransactionModel.find({}).sort({ date: -1 }).lean() : Promise.resolve([]),
    getConfigData("admin_settings", INITIAL_ADMIN_SETTINGS),
  ]);

  let enrichedAdminTeachers = adminTeachers;
  if (includeAdmin && adminTeachers.length > 0) {
    const teacherOwnerIds = adminTeachers.map((t) => t.ownerId).filter(Boolean);
    if (teacherOwnerIds.length > 0) {
      const [allStudents, paidPayments] = await Promise.all([
        StudentModel.find({ ownerId: { $in: teacherOwnerIds } }, { ownerId: 1 }).lean(),
        PaymentModel.find(
          { ownerId: { $in: teacherOwnerIds }, status: "Paid" },
          { ownerId: 1, amount: 1 }
        ).lean(),
      ]);

      const studentCounts = new Map();
      for (const s of allStudents) {
        studentCounts.set(s.ownerId, (studentCounts.get(s.ownerId) ?? 0) + 1);
      }

      const feeTotals = new Map();
      for (const p of paidPayments) {
        feeTotals.set(p.ownerId, (feeTotals.get(p.ownerId) ?? 0) + (Number(p.amount) || 0));
      }

      enrichedAdminTeachers = adminTeachers.map((t) => ({
        ...t,
        studentsCount: t.ownerId ? studentCounts.get(t.ownerId) ?? t.studentsCount : t.studentsCount,
        monthlyCollection: t.ownerId
          ? feeTotals.get(t.ownerId) ?? t.monthlyCollection
          : t.monthlyCollection,
      }));
    }
  }

  const plans = dbPlans.length > 0 ? stripMongoIds(dbPlans) : SUBSCRIPTION_PLANS;

  return {
    batches: stripMongoIds(batches),
    students: stripMongoIds(students),
    attendance: stripMongoIds(attendance),
    payments: stripMongoIds(payments),
    mandates: stripMongoIds(mandates),
    timetableEntries: stripMongoIds(timetableEntries),
    internalExams: stripMongoIds(internalExams),
    whatsappLogs: stripMongoIds(whatsappLogs),
    plans,
    settings,
    subscription,
    adminTeachers: stripMongoIds(enrichedAdminTeachers),
    adminTransactions: stripMongoIds(adminTransactions),
    adminSettings,
  };
}
