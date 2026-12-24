import { Schema } from "mongoose";
import { AdminTransaction } from "@/types";
import { CLEAN_SCHEMA_OPTIONS, getOrCreateModel } from "./helpers";

const adminTransactionSchema = new Schema<AdminTransaction>(
  {
    id: { type: String, required: true, unique: true, index: true },
    teacherName: { type: String, required: true },
    instituteName: { type: String, required: true },
    type: {
      type: String,
      enum: ["Subscription", "Fee AutoPay Settlement"],
      required: true,
    },
    amount: { type: Number, required: true },
    date: { type: String, required: true },
    status: { type: String, enum: ["Success", "Pending", "Failed"], required: true },
    reference: { type: String, required: true },
  },
  CLEAN_SCHEMA_OPTIONS
);

export const AdminTransactionModel = getOrCreateModel<AdminTransaction>(
  "AdminTransaction",
  adminTransactionSchema
);
