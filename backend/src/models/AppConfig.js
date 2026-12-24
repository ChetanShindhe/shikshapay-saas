import { Schema } from "mongoose";
import { CLEAN_SCHEMA_OPTIONS, getOrCreateModel } from "./helpers.js";

const appConfigSchema = new Schema(
  {
    key: {
      type: String,
      enum: ["teacher_settings", "teacher_subscription", "admin_settings"],
      required: true,
      unique: true,
    },
    data: { type: Schema.Types.Mixed, required: true },
  },
  CLEAN_SCHEMA_OPTIONS
);

export const AppConfigModel = getOrCreateModel("AppConfig", appConfigSchema);
