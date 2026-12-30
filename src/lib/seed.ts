import bcrypt from "bcryptjs";
import { connectToDatabase } from "@/lib/db";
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
  UserModel,
  WhatsAppLogModel,
} from "@/models";

let seedPromise: Promise<void> | null = null;

async function ensureUserIndexes(): Promise<void> {
  try {
    const indexes = await UserModel.collection.indexes();
    const emailIdx = indexes.find((idx) => idx.name === "email_1");
    if (emailIdx && !emailIdx.sparse) {
      await UserModel.collection.dropIndex("email_1");
    }
  } catch {

  }
  await UserModel.syncIndexes().catch(() => { });
}

async function ensureAdminUserExists(): Promise<void> {
  await ensureUserIndexes();

  const creatorUsername = (process.env.CREATOR_USERNAME || "admin").trim().toLowerCase();
  const creatorPassword = process.env.CREATOR_PASSWORD || "demo-password-123";

  const existingAdmin = await UserModel.findOne({ role: "admin" }).lean();
  if (existingAdmin) {
    if (!existingAdmin.username) {
      await UserModel.updateOne(
        { id: existingAdmin.id },
        { $set: { username: creatorUsername } }
      );
    }
    return;
  }

  const defaultPasswordHash = await bcrypt.hash(creatorPassword, 10);
  await UserModel.updateOne(
    {
      $or: [
        { id: "user-admin-1" },
        { username: creatorUsername },
        { email: "admin@shikshapay.in" },
      ],
    },
    {
      $setOnInsert: {
        id: "user-admin-1",
        username: creatorUsername,
        name: "App Creator (Admin)",
        email: "admin@shikshapay.in",
        phone: "9820000001",
        passwordHash: defaultPasswordHash,
        role: "admin",
        instituteName: "ShikshaPay",
        status: "Active",
      },
    },
    { upsert: true }
  );
}

export async function ensureDatabaseSeeded(): Promise<void> {
  await connectToDatabase();

  if (seedPromise) {
    await seedPromise;
    return;
  }

  seedPromise = (async () => {
    await ensureAdminUserExists();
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
    InternalExamModel.deleteMany({}),
    StudentModel.deleteMany({}),
    AttendanceModel.deleteMany({}),
    PaymentModel.deleteMany({}),
    MandateModel.deleteMany({}),
    WhatsAppLogModel.deleteMany({}),
    AdminTeacherModel.deleteMany({}),
    AdminTransactionModel.deleteMany({}),
    AppConfigModel.deleteMany({}),
  ]);

  await ensureAdminUserExists();
}
