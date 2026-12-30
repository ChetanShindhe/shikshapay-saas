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

  const envUsername = (process.env.CREATOR_USERNAME || "").trim().toLowerCase();
  const envPassword = process.env.CREATOR_PASSWORD || "";
  const creatorUsername = envUsername || "admin";
  const creatorPassword = envPassword || "demo-password-123";

  const existingAdmin = await UserModel.findOne({ role: "admin" }).lean();
  if (existingAdmin) {
    const updates = {};
    if (!existingAdmin.username) {
      updates.username = creatorUsername;
    } else if (
      envUsername &&
      !existingAdmin.credentialsCustomized &&
      existingAdmin.username !== envUsername
    ) {
      updates.username = envUsername;
    }
    if (envPassword && !existingAdmin.credentialsCustomized) {
      const same = await bcrypt.compare(envPassword, existingAdmin.passwordHash);
      if (!same) {
        updates.passwordHash = await bcrypt.hash(envPassword, 10);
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
