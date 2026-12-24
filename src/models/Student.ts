import { Schema } from "mongoose";
import { Student } from "@/types";
import { CLEAN_SCHEMA_OPTIONS, getOrCreateModel } from "./helpers";

const studentSchema = new Schema<Student>(
  {
    id: { type: String, required: true, unique: true, index: true },
    slug: { type: String, required: true, unique: true, index: true },
    name: { type: String, required: true, trim: true },
    parentName: { type: String, required: true, trim: true },
    parentPhone: { type: String, required: true, trim: true },
    batchId: { type: String, required: true, index: true },
    monthlyFee: { type: Number, required: true, min: 0 },
    billingDate: { type: Number, required: true, min: 1, max: 28 },
    autoPayStatus: {
      type: String,
      enum: ["Active", "Pending", "Failed", "Cancelled", "Not Set"],
      default: "Not Set",
    },
    paymentStatus: {
      type: String,
      enum: ["Paid", "Pending", "Failed", "Overdue"],
      default: "Pending",
    },
    mandateId: { type: String },
    joinedDate: { type: String, required: true },
  },
  CLEAN_SCHEMA_OPTIONS
);

export const StudentModel = getOrCreateModel<Student>("Student", studentSchema);
