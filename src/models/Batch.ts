import { Schema } from "mongoose";
import { Batch } from "@/types";
import { CLEAN_SCHEMA_OPTIONS, getOrCreateModel } from "./helpers";

const batchSchema = new Schema<Batch>(
  {
    id: { type: String, required: true, unique: true, index: true },
    name: { type: String, required: true, trim: true },
    subject: { type: String, required: true, trim: true },
    grade: { type: String, required: true, trim: true },
    timing: { type: String, required: true, trim: true },
    teacherName: { type: String, required: true, trim: true },
    defaultFee: { type: Number, required: true, min: 0 },
    days: {
      type: [String],
      enum: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"],
      default: ["Mon", "Wed", "Fri", "Sat"],
    },
    academicYear: { type: String, default: "2026" },
    semester: { type: String, default: "" },
    createdAt: { type: String, required: true },
  },
  CLEAN_SCHEMA_OPTIONS
);

export const BatchModel = getOrCreateModel<Batch>("Batch", batchSchema);
