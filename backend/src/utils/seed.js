import bcrypt from "bcryptjs";
import { connectToDatabase } from "../config/db.js";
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
} from "../models/index.js";

let seedPromise = null;

async function ensureUserIndexes() {
  try {
    const indexes = await UserModel.collection.indexes();
    const emailIdx = indexes.find((idx) => idx.name === "email_1");
    if (emailIdx && !emailIdx.sparse) {
      await UserModel.collection.dropIndex("email_1");
    }
  } catch {
  }
  await UserModel.syncIndexes().catch(() => {});
}

async function ensureAdminUserExists() {
  await ensureUserIndexes();

  const creatorUsername = (process.env.CREATOR_USERNAME || "admin").trim().toLowerCase();
  const creatorPassword = process.env.CREATOR_PASSWORD || "demo-password-123";

  const existingAdmin = await UserModel.findOne({ role: "admin" }).lean();
  if (existingAdmin) {
    const updates = {};
    if (existingAdmin.username !== creatorUsername) {
      updates.username = creatorUsername;
    }
    if (process.env.CREATOR_PASSWORD) {
      const same = await bcrypt.compare(creatorPassword, existingAdmin.passwordHash);
      if (!same) {
        updates.passwordHash = await bcrypt.hash(creatorPassword, 10);
      }
    }
    if (Object.keys(updates).length > 0) {
      await UserModel.updateOne({ id: existingAdmin.id }, { $set: updates });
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
        city: "",
        status: "Active",
      },
    },
    { upsert: true }
  );
}

export async function ensureDatabaseSeeded() {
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

export async function resetDatabaseToSeed() {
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
    TimetableEntryModel.deleteMany({}),
    WhatsAppLogModel.deleteMany({}),
    AdminTeacherModel.deleteMany({}),
    AdminTransactionModel.deleteMany({}),
    AppConfigModel.deleteMany({}),
  ]);

  await ensureAdminUserExists();
}
