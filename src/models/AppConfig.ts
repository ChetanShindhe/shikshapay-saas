import { Schema } from "mongoose";
import { CLEAN_SCHEMA_OPTIONS, getOrCreateModel } from "./helpers";

export type AppConfigKey = "teacher_settings" | "teacher_subscription" | "admin_settings";

export interface AppConfigDoc {
  key: AppConfigKey;
  data: unknown;
}

const appConfigSchema = new Schema<AppConfigDoc>(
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

export const AppConfigModel = getOrCreateModel<AppConfigDoc>("AppConfig", appConfigSchema);
