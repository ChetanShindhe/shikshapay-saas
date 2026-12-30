import { Schema } from "mongoose";
import { CLEAN_SCHEMA_OPTIONS, getOrCreateModel } from "./helpers.js";

const userSchema = new Schema(
  {
    id: { type: String, required: true, unique: true, index: true },
    username: { type: String, unique: true, sparse: true, lowercase: true, trim: true },
    name: { type: String, required: true, trim: true },
    email: { type: String, unique: true, sparse: true, lowercase: true, trim: true },
    phone: { type: String, trim: true, default: "" },
    passwordHash: { type: String, required: true },
    role: { type: String, enum: ["teacher", "admin", "principal"], required: true, default: "teacher" },
    instituteName: { type: String, trim: true },
    city: { type: String, trim: true, default: "" },
    collegeCode: { type: String, trim: true, uppercase: true, default: "" },
    credentialsCustomized: { type: Boolean, default: false },
    status: { type: String, enum: ["Active", "Trial", "Suspended"], default: "Active" },
  },
  { ...CLEAN_SCHEMA_OPTIONS, timestamps: true }
);

export const UserModel = getOrCreateModel("User", userSchema);
