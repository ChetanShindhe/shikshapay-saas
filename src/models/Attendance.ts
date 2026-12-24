import { Schema } from "mongoose";
import { AttendanceRecord } from "@/types";
import { CLEAN_SCHEMA_OPTIONS, getOrCreateModel } from "./helpers";

const attendanceSchema = new Schema<AttendanceRecord>(
  {
    id: { type: String, required: true, unique: true, index: true },
    date: { type: String, required: true, index: true },
    batchId: { type: String, required: true, index: true },
    studentId: { type: String, required: true, index: true },
    status: { type: String, enum: ["Present", "Absent"], required: true },
    markedAt: { type: String, required: true },
    notifiedParent: { type: Boolean },
  },
  CLEAN_SCHEMA_OPTIONS
);

attendanceSchema.index({ date: 1, batchId: 1, studentId: 1 }, { unique: true });

export const AttendanceModel = getOrCreateModel<AttendanceRecord>("Attendance", attendanceSchema);
