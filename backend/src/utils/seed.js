import bcrypt from "bcryptjs";
import { connectToDatabase } from "../config/db.js";
import {
  INITIAL_ADMIN_SETTINGS,
  INITIAL_ADMIN_TEACHERS,
  INITIAL_ADMIN_TRANSACTIONS,
  INITIAL_BATCHES,
  INITIAL_MANDATES,
  INITIAL_PAYMENTS,
  INITIAL_STUDENTS,
  INITIAL_TEACHER_SETTINGS,
  INITIAL_TEACHER_SUBSCRIPTION,
  SUBSCRIPTION_PLANS,
  buildInitialAttendance,
  buildInitialWhatsAppLogs,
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
  UserModel,
  WhatsAppLogModel,
} from "../models/index.js";

let seedPromise = null;

async function insertDefaultUsers() {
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

async function insertAllSeedData() {
  await Promise.all([
    insertDefaultUsers(),
    PlanModel.insertMany(SUBSCRIPTION_PLANS),
    BatchModel.insertMany(INITIAL_BATCHES),
    StudentModel.insertMany(INITIAL_STUDENTS),
    AttendanceModel.insertMany(buildInitialAttendance()),
    PaymentModel.insertMany(INITIAL_PAYMENTS),
    MandateModel.insertMany(INITIAL_MANDATES),
    WhatsAppLogModel.insertMany(buildInitialWhatsAppLogs()),
    AdminTeacherModel.insertMany(INITIAL_ADMIN_TEACHERS),
    AdminTransactionModel.insertMany(INITIAL_ADMIN_TRANSACTIONS),
    AppConfigModel.insertMany([
      { key: "teacher_settings", data: INITIAL_TEACHER_SETTINGS },
      { key: "teacher_subscription", data: INITIAL_TEACHER_SUBSCRIPTION },
      { key: "admin_settings", data: INITIAL_ADMIN_SETTINGS },
    ]),
  ]);
}

export async function ensureDatabaseSeeded() {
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
      await insertDefaultUsers();
    }
  })().finally(() => {
    seedPromise = null;
  });

  await seedPromise;
}

export async function resetDatabaseToSeed() {
  await connectToDatabase();

  await Promise.all([
    UserModel.deleteMany({}),
    PlanModel.deleteMany({}),
    BatchModel.deleteMany({}),
    StudentModel.deleteMany({}),
    AttendanceModel.deleteMany({}),
    PaymentModel.deleteMany({}),
    MandateModel.deleteMany({}),
    TimetableEntryModel.deleteMany({}),
    WhatsAppLogModel.deleteMany({}),
    AdminTeacherModel.deleteMany({}),
    AdminTransactionModel.deleteMany({}),
    AppConfigModel.deleteMany({}),
  ]);

  await insertAllSeedData();
}
