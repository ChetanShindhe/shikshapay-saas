import { Schema } from "mongoose";
import { WhatsAppLog } from "@/types";
import { CLEAN_SCHEMA_OPTIONS, getOrCreateModel } from "./helpers";

const whatsappLogSchema = new Schema<WhatsAppLog>(
  {
    id: { type: String, required: true, unique: true, index: true },
    studentId: { type: String, required: true, index: true },
    parentName: { type: String, required: true },
    parentPhone: { type: String, required: true },
    messageType: {
      type: String,
      enum: [
        "Student Absent Alert",
        "Fee Reminder",
        "Payment Confirmation",
        "AutoPay Mandate Link",
        "Internal Marks Report",
      ],
      required: true,
    },
    content: { type: String, required: true },
    timestamp: { type: String, required: true },
    status: {
      type: String,
      enum: ["Sent", "Delivered", "Read", "Failed"],
      default: "Delivered",
    },
    provider: {
      type: String,
      enum: ["meta-cloud", "simulated"],
      default: "simulated",
    },
    providerMessageId: { type: String, index: true },
    errorDetail: { type: String },
  },
  CLEAN_SCHEMA_OPTIONS
);

export const WhatsAppLogModel = getOrCreateModel<WhatsAppLog>("WhatsAppLog", whatsappLogSchema);
