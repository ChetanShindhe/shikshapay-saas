import { Schema } from "mongoose";
import { PaymentRecord } from "@/types";
import { CLEAN_SCHEMA_OPTIONS, getOrCreateModel } from "./helpers";

const paymentSchema = new Schema<PaymentRecord>(
  {
    id: { type: String, required: true, unique: true, index: true },
    receiptNo: { type: String, required: true, unique: true },
    studentId: { type: String, required: true, index: true },
    billingMonth: { type: String, required: true },
    amount: { type: Number, required: true, min: 0 },
    paymentDate: { type: String, required: true },
    method: {
      type: String,
      enum: [
        "UPI AutoPay",
        "PhonePe UPI",
        "Google Pay UPI",
        "UPI Manual",
        "Cash",
        "Bank Transfer",
      ],
      required: true,
    },
    status: {
      type: String,
      enum: ["Paid", "Pending", "Failed", "Overdue"],
      required: true,
    },
    transactionRef: { type: String },
  },
  CLEAN_SCHEMA_OPTIONS
);

export const PaymentModel = getOrCreateModel<PaymentRecord>("Payment", paymentSchema);
