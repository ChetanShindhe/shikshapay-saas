import { Schema } from "mongoose";
import { CLEAN_SCHEMA_OPTIONS, getOrCreateModel } from "./helpers.js";

const userSchema = new Schema(
  {
    id: { type: String, required: true, unique: true, index: true },
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    phone: { type: String, required: true, trim: true },
    passwordHash: { type: String, required: true },
    role: { type: String, enum: ["teacher", "admin"], required: true, default: "teacher" },
    instituteName: { type: String, trim: true },
    status: { type: String, enum: ["Active", "Trial", "Suspended"], default: "Active" },
  },
  { ...CLEAN_SCHEMA_OPTIONS, timestamps: true }
);

export const UserModel = getOrCreateModel("User", userSchema);
