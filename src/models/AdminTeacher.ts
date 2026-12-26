import { Schema } from "mongoose";
import { AdminTeacher } from "@/types";
import { CLEAN_SCHEMA_OPTIONS, getOrCreateModel } from "./helpers";

const adminTeacherSchema = new Schema<AdminTeacher>(
  {
    id: { type: String, required: true, unique: true, index: true },
    ownerId: { type: String, index: true },
    username: { type: String, trim: true, default: "" },
    name: { type: String, required: true },
    instituteName: { type: String, required: true },
    city: { type: String, default: "" },
    phone: { type: String, default: "" },
    email: { type: String, default: "" },
    planId: { type: String, enum: ["starter", "basic", "pro"], required: true },
    studentsCount: { type: Number, required: true, default: 0 },
    monthlyCollection: { type: Number, required: true, default: 0 },
    status: { type: String, enum: ["Active", "Trial", "Suspended"], default: "Active" },
    joinedDate: { type: String, required: true },
  },
  CLEAN_SCHEMA_OPTIONS
);

export const AdminTeacherModel = getOrCreateModel<AdminTeacher>(
  "AdminTeacher",
  adminTeacherSchema
);
