import { Router } from "express";
import { requireAuth } from "../middleware/auth.js";
import { asyncHandler } from "../middleware/errorHandler.js";
import { BatchModel, InternalExamModel, StudentModel, stripMongoIds } from "../models/index.js";
import { getTodayISO } from "../utils/format.js";
import { ensureDatabaseSeeded } from "../utils/seed.js";
import {
  buildOwnerFilter,
  getTeacherSettings,
  getWorkspaceOwnerId,
  incrementWhatsAppUsage,
} from "../utils/storeHelpers.js";
import { buildInternalMarksMessage, createAndSendWhatsAppLog } from "../utils/whatsappSender.js";
import { generateClassWiseMarksPdfBuffer, sanitizePdfFilename } from "../utils/pdfGenerator.js";

const router = Router();
router.use(requireAuth(["teacher", "admin"]));

function sanitizeMarksEntries(rawMarks, batchStudents, maxMarks) {
  const byStudentId = new Map();
  if (Array.isArray(rawMarks)) {
    for (const item of rawMarks) {
      if (item && typeof item.studentId === "string") {
        byStudentId.set(item.studentId, item);
      }
    }
  }

  return batchStudents.map((stu) => {
    const incoming = byStudentId.get(stu.id);
    const absent = Boolean(incoming?.absent);
    let obtained = null;
    if (!absent && incoming?.obtainedMarks !== "" && incoming?.obtainedMarks !== null && incoming?.obtainedMarks !== undefined) {
      const numeric = Number(incoming.obtainedMarks);
      if (!Number.isNaN(numeric)) {
        obtained = Math.min(Math.max(0, numeric), maxMarks);
      }
    }
    return {
      studentId: stu.id,
      studentName: stu.name,
      parentName: stu.parentName || "",
      parentPhone: stu.parentPhone || "",
      obtainedMarks: obtained,
      absent,
      remarks: typeof incoming?.remarks === "string" ? incoming.remarks.trim() : "",
    };
  });
}

async function dispatchInternalMarksWhatsApp({ exam, settings, ownerId, teacherName }) {
  const sentLogs = [];
  const baseTs = Date.now();

  for (let idx = 0; idx < exam.marks.length; idx++) {
    const entry = exam.marks[idx];
    const digits = String(entry.parentPhone || "").replace(/\D/g, "");
    if (digits.length < 10) continue;

    const content = buildInternalMarksMessage({
      parentName: entry.parentName,
      studentName: entry.studentName,
      batchName: exam.batchName,
      semester: exam.semester || "",
      examName: exam.examName,
      subject: exam.subject,
      obtainedMarks: entry.obtainedMarks,
      maxMarks: exam.maxMarks,
      passingMarks: exam.passingMarks,
      absent: entry.absent,
      examDate: exam.examDate,
      teacherName: teacherName || settings.teacherName || "Faculty",
      instituteName: settings.instituteName || exam.instituteName || "College",
    });

    const log = await createAndSendWhatsAppLog({
      id: `wa-int-${baseTs}-${idx}`,
      ownerId,
      studentId: entry.studentId,
      parentName: entry.parentName || entry.studentName,
      parentPhone: digits.slice(-10),
      messageType: "Internal Marks Report",
      content,
      timestamp: new Date().toISOString(),
      templateParams: [
        entry.parentName || "Parent",
        entry.studentName,
        exam.examName,
        entry.absent ? "ABSENT" : `${entry.obtainedMarks ?? 0}/${exam.maxMarks}`,
      ],
    });
    sentLogs.push(log);
  }

  let whatsappUsedThisMonth;
  if (sentLogs.length > 0) {
    whatsappUsedThisMonth = await incrementWhatsAppUsage(sentLogs.length, ownerId);
  }

  return { sentLogs, whatsappUsedThisMonth };
}

router.get(
  "/",
  asyncHandler(async (req, res) => {
    await ensureDatabaseSeeded();
    const ownerId = getWorkspaceOwnerId(req.user);
    const exams = await InternalExamModel.find(buildOwnerFilter(ownerId))
      .sort({ examDate: -1, createdAt: -1 })
      .lean();
    return res.json({ internalExams: stripMongoIds(exams) });
  })
);

router.post(
  "/",
  asyncHandler(async (req, res) => {
    await ensureDatabaseSeeded();

    const ownerId = getWorkspaceOwnerId(req.user);
    const ownerFilter = buildOwnerFilter(ownerId);
    const {
      id: incomingId,
      batchId,
      semester,
      examName,
      subject,
      maxMarks,
      passingMarks,
      examDate,
      marks,
      publish,
    } = req.body ?? {};

    const cleanBatchId = typeof batchId === "string" ? batchId.trim() : "";
    const cleanSemester = typeof semester === "string" ? semester.trim() : "";
    const cleanExamName = typeof examName === "string" ? examName.trim() : "";
    const cleanSubject = typeof subject === "string" ? subject.trim() : "";
    const numericMax = Number(maxMarks);
    const numericPassing = Number(passingMarks ?? 0);
    const cleanDate = typeof examDate === "string" && examDate.trim() ? examDate.trim() : getTodayISO();

    if (!cleanBatchId || !cleanExamName || !cleanSubject || Number.isNaN(numericMax) || numericMax <= 0) {
      return res.status(400).json({
        error: "Class/batch, internal exam name, subject, and valid max marks (> 0) are required.",
      });
    }

    const [batch, batchStudents, settings] = await Promise.all([
      BatchModel.findOne({ id: cleanBatchId, ...ownerFilter }).lean(),
      StudentModel.find({ batchId: cleanBatchId, ...ownerFilter }).sort({ joinedDate: 1 }).lean(),
      getTeacherSettings(req.user),
    ]);

    if (!batch) {
      return res.status(404).json({ error: "Selected batch/class was not found." });
    }

    const sanitizedMarks = sanitizeMarksEntries(marks, batchStudents, numericMax);
    const shouldPublish = Boolean(publish);
    const examId = typeof incomingId === "string" && incomingId.trim() ? incomingId.trim() : `int-${Date.now()}`;

    const existing = await InternalExamModel.findOne({ id: examId, ...ownerFilter });
    const nowIso = new Date().toISOString();

    const pdfReportNo =
      existing?.pdfReportNo ||
      `PDF-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`;

    const payload = {
      id: examId,
      ownerId,
      teacherName: settings.teacherName || req.user.name,
      instituteName: settings.instituteName || req.user.instituteName || "",
      batchId: batch.id,
      batchName: batch.name,
      academicYear: batch.academicYear || settings.academicYear || "",
      semester: cleanSemester || batch.semester || "",
      examName: cleanExamName,
      subject: cleanSubject,
      maxMarks: numericMax,
      passingMarks: Math.min(Math.max(0, Number.isNaN(numericPassing) ? 0 : numericPassing), numericMax),
      examDate: cleanDate,
      status: shouldPublish ? "Completed" : existing?.status || "Draft",
      publishedAt: shouldPublish ? nowIso : existing?.publishedAt || "",
      pdfSentToPrincipal: true,
      pdfSentAt: nowIso,
      pdfReportNo,
      marks: sanitizedMarks,
    };

    let savedExam;
    if (existing) {
      Object.assign(existing, payload);
      await existing.save();
      savedExam = existing;
    } else {
      savedExam = await InternalExamModel.create(payload);
    }

    let sentLogs = [];
    let whatsappUsedThisMonth;
    if (shouldPublish) {
      const dispatched = await dispatchInternalMarksWhatsApp({
        exam: savedExam,
        settings,
        ownerId,
        teacherName: settings.teacherName || req.user.name,
      });
      sentLogs = dispatched.sentLogs;
      whatsappUsedThisMonth = dispatched.whatsappUsedThisMonth;
      savedExam.notifiedCount = (savedExam.notifiedCount || 0) + sentLogs.length;
      await savedExam.save();
    }

    return res.status(existing ? 200 : 201).json({
      exam: savedExam.toJSON(),
      sentLogs,
      notifiedCount: sentLogs.length,
      whatsappUsedThisMonth,
    });
  })
);

router.post(
  "/:id/notify",
  asyncHandler(async (req, res) => {
    await ensureDatabaseSeeded();
    const ownerId = getWorkspaceOwnerId(req.user);
    const ownerFilter = buildOwnerFilter(ownerId);

    const exam = await InternalExamModel.findOne({ id: req.params.id, ...ownerFilter });
    if (!exam) {
      return res.status(404).json({ error: "Internal exam record not found." });
    }

    const settings = await getTeacherSettings(req.user);
    const nowIso = new Date().toISOString();
    exam.status = "Completed";
    if (!exam.publishedAt) {
      exam.publishedAt = nowIso;
    }
    exam.pdfSentToPrincipal = true;
    exam.pdfSentAt = nowIso;
    if (!exam.pdfReportNo) {
      exam.pdfReportNo = `PDF-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`;
    }

    const { sentLogs, whatsappUsedThisMonth } = await dispatchInternalMarksWhatsApp({
      exam,
      settings,
      ownerId,
      teacherName: settings.teacherName || req.user.name,
    });
    exam.notifiedCount = (exam.notifiedCount || 0) + sentLogs.length;
    await exam.save();

    return res.json({
      exam: exam.toJSON(),
      sentLogs,
      notifiedCount: sentLogs.length,
      whatsappUsedThisMonth,
    });
  })
);

router.get(
  "/:id/pdf",
  asyncHandler(async (req, res) => {
    await ensureDatabaseSeeded();
    const ownerId = getWorkspaceOwnerId(req.user);
    const exam = await InternalExamModel.findOne({
      id: req.params.id,
      ...buildOwnerFilter(ownerId),
    }).lean();

    if (!exam) {
      return res.status(404).json({ error: "Internal exam not found." });
    }

    const settings = await getTeacherSettings(req.user);
    const pdfBuffer = generateClassWiseMarksPdfBuffer({
      collegeName: exam.instituteName || settings.instituteName || "ShikshaPay College",
      principalName: "College Principal",
      title: "CLASS-WISE INTERNAL MARKS REPORT",
      exams: [exam],
    });

    const filename = `${sanitizePdfFilename(
      `${exam.batchName}_${exam.semester || ""}_${exam.examName}_${exam.subject}`
    )}.pdf`;
    const disposition = req.query?.inline === "1" ? "inline" : "attachment";
    res.setHeader("Content-Type", "application/pdf");
    res.setHeader("Content-Disposition", `${disposition}; filename="${filename}"`);
    res.setHeader("Cache-Control", "no-store");
    return res.send(pdfBuffer);
  })
);

router.delete(
  "/:id",
  asyncHandler(async (req, res) => {
    await ensureDatabaseSeeded();
    const ownerId = getWorkspaceOwnerId(req.user);
    const deleted = await InternalExamModel.deleteOne({
      id: req.params.id,
      ...buildOwnerFilter(ownerId),
    });
    if (!deleted.deletedCount) {
      return res.status(404).json({ error: "Internal exam not found." });
    }
    return res.json({ ok: true });
  })
);

export default router;
