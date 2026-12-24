import bcrypt from "bcryptjs";
import {
  INITIAL_ADMIN_SETTINGS,
  INITIAL_ADMIN_TEACHERS,
  INITIAL_ADMIN_TRANSACTIONS,
  INITIAL_ATTENDANCE,
  INITIAL_BATCHES,
  INITIAL_MANDATES,
  INITIAL_PAYMENTS,
  INITIAL_STUDENTS,
  INITIAL_TEACHER_SETTINGS,
  INITIAL_TEACHER_SUBSCRIPTION,
  INITIAL_WHATSAPP_LOGS,
  SUBSCRIPTION_PLANS,
} from "@/data/mockData";
import { connectToDatabase } from "@/lib/db";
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
  UserModel,
  WhatsAppLogModel,
} from "@/models";

let seedPromise: Promise<void> | null = null;

async function insertAllSeedData(): Promise<void> {
  const defaultPasswordHash = await bcrypt.hash("demo-password-123", 10);

  await Promise.all([
    UserModel.insertMany([
      {
        id: "user-teacher-1",
        name: INITIAL_TEACHER_SETTINGS.teacherName,
        email: INITIAL_TEACHER_SETTINGS.email,
        phone: INITIAL_TEACHER_SETTINGS.phone,
        passwordHash: defaultPasswordHash,
        role: "teacher",
        instituteName: INITIAL_TEACHER_SETTINGS.instituteName,
        status: "Active",
      },
      {
        id: "user-admin-1",
        name: "ShikshaPay Super Admin",
        email: "admin@shikshapay.in",
        phone: "9820000001",
        passwordHash: defaultPasswordHash,
        role: "admin",
        instituteName: "ShikshaPay HQ",
        status: "Active",
      },
    ]),
    PlanModel.insertMany(SUBSCRIPTION_PLANS),
    BatchModel.insertMany(INITIAL_BATCHES),
    StudentModel.insertMany(INITIAL_STUDENTS),
    AttendanceModel.insertMany(INITIAL_ATTENDANCE),
    PaymentModel.insertMany(INITIAL_PAYMENTS),
    MandateModel.insertMany(INITIAL_MANDATES),
    WhatsAppLogModel.insertMany(INITIAL_WHATSAPP_LOGS),
    AdminTeacherModel.insertMany(INITIAL_ADMIN_TEACHERS),
    AdminTransactionModel.insertMany(INITIAL_ADMIN_TRANSACTIONS),
    AppConfigModel.insertMany([
      { key: "teacher_settings", data: INITIAL_TEACHER_SETTINGS },
      { key: "teacher_subscription", data: INITIAL_TEACHER_SUBSCRIPTION },
      { key: "admin_settings", data: INITIAL_ADMIN_SETTINGS },
    ]),
  ]);
}

export async function ensureDatabaseSeeded(): Promise<void> {
  await connectToDatabase();

  if (seedPromise) {
    await seedPromise;
    return;
  }

  seedPromise = (async () => {
    const [planCount, userCount] = await Promise.all([
      PlanModel.countDocuments(),
      UserModel.countDocuments(),
    ]);

    if (planCount === 0 && userCount === 0) {
      await insertAllSeedData();
    } else if (userCount === 0) {
      const defaultPasswordHash = await bcrypt.hash("demo-password-123", 10);
      await UserModel.insertMany([
        {
          id: "user-teacher-1",
          name: INITIAL_TEACHER_SETTINGS.teacherName,
          email: INITIAL_TEACHER_SETTINGS.email,
          phone: INITIAL_TEACHER_SETTINGS.phone,
          passwordHash: defaultPasswordHash,
          role: "teacher",
          instituteName: INITIAL_TEACHER_SETTINGS.instituteName,
          status: "Active",
        },
        {
          id: "user-admin-1",
          name: "ShikshaPay Super Admin",
          email: "admin@shikshapay.in",
          phone: "9820000001",
          passwordHash: defaultPasswordHash,
          role: "admin",
          instituteName: "ShikshaPay HQ",
          status: "Active",
        },
      ]);
    }
  })().finally(() => {
    seedPromise = null;
  });

  await seedPromise;
}

export async function resetDatabaseToSeed(): Promise<void> {
  await connectToDatabase();

  await Promise.all([
    UserModel.deleteMany({}),
    PlanModel.deleteMany({}),
    BatchModel.deleteMany({}),
    StudentModel.deleteMany({}),
    AttendanceModel.deleteMany({}),
    PaymentModel.deleteMany({}),
    MandateModel.deleteMany({}),
    WhatsAppLogModel.deleteMany({}),
    AdminTeacherModel.deleteMany({}),
    AdminTransactionModel.deleteMany({}),
    AppConfigModel.deleteMany({}),
  ]);

  await insertAllSeedData();
}
