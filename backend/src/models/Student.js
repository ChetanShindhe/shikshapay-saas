import { Schema } from "mongoose";
import { CLEAN_SCHEMA_OPTIONS, getOrCreateModel } from "./helpers.js";

const studentSchema = new Schema(
  {
    id: { type: String, required: true, unique: true, index: true },
    ownerId: { type: String, index: true },
    slug: { type: String, required: true, unique: true, index: true },
    name: { type: String, required: true, trim: true },
    parentName: { type: String, required: true, trim: true },
    parentPhone: { type: String, required: true, trim: true },
    batchId: { type: String, required: true, index: true },
    monthlyFee: { type: Number, required: true, min: 0 },
    feeType: {
      type: String,
      enum: ["monthly", "yearly"],
      default: "monthly",
    },
    billingDate: { type: Number, required: true, min: 1, max: 28 },
    billingMonth: {
      type: Number,
      min: 1,
      max: 12,
      required: function () {
        return this.feeType === "yearly";
      },
    },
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

export const StudentModel = getOrCreateModel("Student", studentSchema);
