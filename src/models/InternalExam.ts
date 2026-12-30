import { Schema } from "mongoose";
import { InternalExam } from "@/types";
import { CLEAN_SCHEMA_OPTIONS, getOrCreateModel } from "./helpers";

const internalMarkEntrySchema = new Schema(
  {
    studentId: { type: String, required: true },
    studentName: { type: String, required: true },
    parentName: { type: String, default: "" },
    parentPhone: { type: String, default: "" },
    obtainedMarks: { type: Number, default: null },
    absent: { type: Boolean, default: false },
    remarks: { type: String, default: "" },
  },
  { _id: false }
);

const internalExamSchema = new Schema<InternalExam>(
  {
    id: { type: String, required: true, unique: true, index: true },
    ownerId: { type: String, required: true, index: true },
    teacherName: { type: String, required: true },
    instituteName: { type: String, default: "" },
    batchId: { type: String, required: true, index: true },
    batchName: { type: String, required: true },
    academicYear: { type: String, default: "" },
    semester: { type: String, default: "" },
    examName: { type: String, required: true, trim: true },
    subject: { type: String, required: true, trim: true },
    maxMarks: { type: Number, required: true, min: 1 },
    passingMarks: { type: Number, required: true, min: 0 },
    examDate: { type: String, required: true },
    status: { type: String, enum: ["Draft", "Completed"], default: "Draft" },
    publishedAt: { type: String, default: "" },
    notifiedCount: { type: Number, default: 0 },
    pdfSentToPrincipal: { type: Boolean, default: true },
    pdfSentAt: { type: String, default: "" },
    pdfReportNo: { type: String, default: "" },
    marks: { type: [internalMarkEntrySchema], default: [] },
  },
  { ...CLEAN_SCHEMA_OPTIONS, timestamps: true }
);

export const InternalExamModel = getOrCreateModel<InternalExam>(
  "InternalExam",
  internalExamSchema
);
