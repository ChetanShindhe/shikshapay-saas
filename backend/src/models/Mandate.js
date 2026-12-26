import { Schema } from "mongoose";
import { CLEAN_SCHEMA_OPTIONS, getOrCreateModel } from "./helpers.js";

const mandateSchema = new Schema(
  {
    id: { type: String, required: true, unique: true, index: true },
    ownerId: { type: String, index: true },
    mandateId: { type: String, required: true, unique: true },
    studentId: { type: String, required: true, index: true },
    monthlyAmount: { type: Number, required: true, min: 0 },
    billingDate: { type: Number, required: true, min: 1, max: 28 },
    status: {
      type: String,
      enum: ["Active", "Pending", "Failed", "Cancelled"],
      required: true,
    },
    upiHandle: { type: String },
    createdAt: { type: String, required: true },
    lastDebitDate: { type: String },
  },
  CLEAN_SCHEMA_OPTIONS
);

export const MandateModel = getOrCreateModel("Mandate", mandateSchema);
