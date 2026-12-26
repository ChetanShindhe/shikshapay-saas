import { Schema } from "mongoose";
import { CLEAN_SCHEMA_OPTIONS, getOrCreateModel } from "./helpers.js";

const timetableEntrySchema = new Schema(
  {
    id: { type: String, required: true, unique: true, index: true },
    ownerId: { type: String, index: true },
    day: {
      type: String,
      required: true,
      enum: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"],
    },
    timeSlot: { type: String, required: true, trim: true },
    title: { type: String, required: true, trim: true },
    subject: { type: String, required: true, trim: true },
    grade: { type: String, required: true, trim: true },
    teacherName: { type: String, required: true, trim: true },
    room: { type: String, trim: true },
    notes: { type: String, trim: true },
    batchId: { type: String, trim: true },
    createdAt: { type: String, required: true },
  },
  CLEAN_SCHEMA_OPTIONS
);

export const TimetableEntryModel = getOrCreateModel("TimetableEntry", timetableEntrySchema);
