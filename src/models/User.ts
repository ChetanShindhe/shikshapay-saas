import { Schema } from "mongoose";
import { UserRole } from "@/types";
import { CLEAN_SCHEMA_OPTIONS, getOrCreateModel } from "./helpers";

export interface UserDoc {
  id: string;
  name: string;
  email: string;
  phone: string;
  passwordHash: string;
  role: UserRole;
  instituteName?: string;
  status: "Active" | "Trial" | "Suspended";
}

const userSchema = new Schema<UserDoc>(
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

export const UserModel = getOrCreateModel<UserDoc>("User", userSchema);
