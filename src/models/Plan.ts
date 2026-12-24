import { Schema } from "mongoose";
import { SubscriptionPlan } from "@/types";
import { CLEAN_SCHEMA_OPTIONS, getOrCreateModel } from "./helpers";

const planSchema = new Schema<SubscriptionPlan>(
  {
    id: { type: String, enum: ["starter", "basic", "pro"], required: true, unique: true },
    name: { type: String, required: true },
    price: { type: Number, required: true, min: 0 },
    periodLabel: { type: String, required: true },
    studentLimit: { type: Number, required: true, min: 1 },
    whatsappLimit: { type: Number, required: true, min: 1 },
    features: { type: [String], default: [] },
    highlighted: { type: Boolean },
  },
  CLEAN_SCHEMA_OPTIONS
);

export const PlanModel = getOrCreateModel<SubscriptionPlan>("Plan", planSchema);
