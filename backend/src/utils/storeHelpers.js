import {
  INITIAL_ADMIN_SETTINGS,
  INITIAL_TEACHER_SETTINGS,
  INITIAL_TEACHER_SUBSCRIPTION,
} from "../data/seedData.js";
import {
  AdminTeacherModel,
  AdminTransactionModel,
  AppConfigModel,
  AttendanceModel,
  BatchModel,
  MandateModel,
  PaymentModel,
  PlanModel,
  StudentModel,
  TimetableEntryModel,
  WhatsAppLogModel,
  stripMongoIds,
} from "../models/index.js";
import { ensureDatabaseSeeded } from "./seed.js";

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

export async function incrementWhatsAppUsage(count) {
  const current = await getConfigData("teacher_subscription", INITIAL_TEACHER_SUBSCRIPTION);
  if (count <= 0) {
    return current.whatsappUsedThisMonth;
  }
  const nextCount = (current.whatsappUsedThisMonth ?? 0) + count;
  await setConfigData("teacher_subscription", {
    ...current,
    whatsappUsedThisMonth: nextCount,
  });
  return nextCount;
}

export async function getFullWorkspaceState(includeAdmin) {
  await ensureDatabaseSeeded();

  const [
    batches,
    students,
    attendance,
    payments,
    mandates,
    timetableEntries,
    whatsappLogs,
    plans,
    settings,
    subscription,
    adminTeachers,
    adminTransactions,
    adminSettings,
  ] = await Promise.all([
    BatchModel.find({}).sort({ createdAt: 1 }).lean(),
    StudentModel.find({}).sort({ joinedDate: 1 }).lean(),
    AttendanceModel.find({}).sort({ date: -1 }).lean(),
    PaymentModel.find({}).sort({ paymentDate: -1 }).lean(),
    MandateModel.find({}).sort({ createdAt: 1 }).lean(),
    TimetableEntryModel.find({}).sort({ createdAt: 1 }).lean(),
    WhatsAppLogModel.find({}).sort({ timestamp: -1 }).lean(),
    PlanModel.find({}).sort({ price: 1 }).lean(),
    getConfigData("teacher_settings", INITIAL_TEACHER_SETTINGS),
    getConfigData("teacher_subscription", INITIAL_TEACHER_SUBSCRIPTION),
    includeAdmin ? AdminTeacherModel.find({}).sort({ joinedDate: 1 }).lean() : Promise.resolve([]),
    includeAdmin ? AdminTransactionModel.find({}).sort({ date: -1 }).lean() : Promise.resolve([]),
    includeAdmin
      ? getConfigData("admin_settings", INITIAL_ADMIN_SETTINGS)
      : Promise.resolve(INITIAL_ADMIN_SETTINGS),
  ]);

  return {
    batches: stripMongoIds(batches),
    students: stripMongoIds(students),
    attendance: stripMongoIds(attendance),
    payments: stripMongoIds(payments),
    mandates: stripMongoIds(mandates),
    timetableEntries: stripMongoIds(timetableEntries),
    whatsappLogs: stripMongoIds(whatsappLogs),
    plans: stripMongoIds(plans),
    settings,
    subscription,
    adminTeachers: stripMongoIds(adminTeachers),
    adminTransactions: stripMongoIds(adminTransactions),
    adminSettings,
  };
}
