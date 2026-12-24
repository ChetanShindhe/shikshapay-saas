import { NextResponse } from "next/server";
import {
  INITIAL_ADMIN_SETTINGS,
  INITIAL_TEACHER_SETTINGS,
  INITIAL_TEACHER_SUBSCRIPTION,
} from "@/data/mockData";
import { ensureDatabaseSeeded } from "@/lib/seed";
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
  WhatsAppLogModel,
  stripMongoIds,
} from "@/models";
import { AppConfigKey } from "@/models/AppConfig";
import {
  AdminPlatformSettings,
  TeacherSettings,
  TeacherSubscription,
} from "@/types";

export function handleApiError(err: unknown): NextResponse {
  console.error("[ShikshaPay API Error]", err);

  const message = err instanceof Error ? err.message : "Unexpected server error";

  if (
    message.includes("MONGODB_URI") ||
    message.includes("Server selection timed out") ||
    message.includes("ECONNREFUSED") ||
    message.includes("MongooseServerSelectionError")
  ) {
    return NextResponse.json({ error: message }, { status: 503 });
  }

  if (
    typeof err === "object" &&
    err !== null &&
    "code" in err &&
    (err as { code?: number }).code === 11000
  ) {
    return NextResponse.json(
      { error: "A record with this unique identifier already exists." },
      { status: 409 }
    );
  }

  if (err instanceof Error && err.name === "ValidationError") {
    return NextResponse.json({ error: err.message }, { status: 400 });
  }

  return NextResponse.json({ error: message }, { status: 500 });
}

export async function getConfigData<T>(key: AppConfigKey, fallback: T): Promise<T> {
  const doc = await AppConfigModel.findOne({ key }).lean();
  if (!doc || !doc.data) return fallback;
  return doc.data as unknown as T;
}

export async function setConfigData<T>(key: AppConfigKey, data: T): Promise<T> {
  const updated = await AppConfigModel.findOneAndUpdate(
    { key },
    { $set: { key, data } },
    { upsert: true, new: true }
  ).lean();
  return (updated?.data as unknown as T) ?? data;
}

export async function incrementWhatsAppUsage(count: number): Promise<number> {
  if (count <= 0) {
    const sub = await getConfigData<TeacherSubscription>(
      "teacher_subscription",
      INITIAL_TEACHER_SUBSCRIPTION
    );
    return sub.whatsappUsedThisMonth;
  }
  const current = await getConfigData<TeacherSubscription>(
    "teacher_subscription",
    INITIAL_TEACHER_SUBSCRIPTION
  );
  const nextCount = (current.whatsappUsedThisMonth ?? 0) + count;
  await setConfigData("teacher_subscription", {
    ...current,
    whatsappUsedThisMonth: nextCount,
  });
  return nextCount;
}

export async function getFullWorkspaceState(includeAdmin: boolean) {
  await ensureDatabaseSeeded();

  const [
    batches,
    students,
    attendance,
    payments,
    mandates,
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
    WhatsAppLogModel.find({}).sort({ timestamp: -1 }).lean(),
    PlanModel.find({}).sort({ price: 1 }).lean(),
    getConfigData<TeacherSettings>("teacher_settings", INITIAL_TEACHER_SETTINGS),
    getConfigData<TeacherSubscription>("teacher_subscription", INITIAL_TEACHER_SUBSCRIPTION),
    includeAdmin ? AdminTeacherModel.find({}).sort({ joinedDate: 1 }).lean() : Promise.resolve([]),
    includeAdmin ? AdminTransactionModel.find({}).sort({ date: -1 }).lean() : Promise.resolve([]),
    includeAdmin
      ? getConfigData<AdminPlatformSettings>("admin_settings", INITIAL_ADMIN_SETTINGS)
      : Promise.resolve(INITIAL_ADMIN_SETTINGS),
  ]);

  return {
    batches: stripMongoIds(batches as unknown as Record<string, unknown>[]),
    students: stripMongoIds(students as unknown as Record<string, unknown>[]),
    attendance: stripMongoIds(attendance as unknown as Record<string, unknown>[]),
    payments: stripMongoIds(payments as unknown as Record<string, unknown>[]),
    mandates: stripMongoIds(mandates as unknown as Record<string, unknown>[]),
    whatsappLogs: stripMongoIds(whatsappLogs as unknown as Record<string, unknown>[]),
    plans: stripMongoIds(plans as unknown as Record<string, unknown>[]),
    settings,
    subscription,
    adminTeachers: stripMongoIds(adminTeachers as unknown as Record<string, unknown>[]),
    adminTransactions: stripMongoIds(adminTransactions as unknown as Record<string, unknown>[]),
    adminSettings,
  };
}
