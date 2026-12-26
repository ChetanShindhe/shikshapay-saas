import { Router } from "express";
import { requireAuth } from "../middleware/auth.js";
import { asyncHandler } from "../middleware/errorHandler.js";
import {
  AttendanceModel,
  BatchModel,
  StudentModel,
  WhatsAppLogModel,
  stripMongoIds,
} from "../models/index.js";
import { formatIndianDate } from "../utils/format.js";
import { buildAbsentAlertContent, getCumulativeAttendanceMap } from "../utils/attendanceStats.js";
import { ensureDatabaseSeeded } from "../utils/seed.js";
import {
  buildOwnerFilter,
  getTeacherSettings,
  getWorkspaceOwnerId,
  incrementWhatsAppUsage,
} from "../utils/storeHelpers.js";
import { sendWhatsAppMessage } from "../utils/whatsappSender.js";

const router = Router();
router.use(requireAuth(["teacher", "admin"]));

router.get(
  "/",
  asyncHandler(async (req, res) => {
    await ensureDatabaseSeeded();
    const ownerId = getWorkspaceOwnerId(req.user);
    const docs = await AttendanceModel.find(buildOwnerFilter(ownerId))
      .sort({ date: -1 })
      .lean();
    return res.json({ attendance: stripMongoIds(docs) });
  })
);

router.post(
  "/",
  asyncHandler(async (req, res) => {
    await ensureDatabaseSeeded();

    const ownerId = getWorkspaceOwnerId(req.user);
    const ownerFilter = buildOwnerFilter(ownerId);
    const batchId = req.body?.batchId?.trim();
    const date = req.body?.date?.trim();
    const statuses = req.body?.statuses ?? {};

    if (!batchId || !date) {
      return res.status(400).json({ error: "Batch ID and date are required." });
    }

    const [batch, batchStudents, settings] = await Promise.all([
      BatchModel.findOne({ id: batchId, ...ownerFilter }).lean(),
      StudentModel.find({ batchId, ...ownerFilter }).lean(),
      getTeacherSettings(req.user),
    ]);

    const nowIso = new Date().toISOString();
    const alreadyNotified = new Set(req.body?.alreadyNotifiedStudentIds ?? []);

    const records = batchStudents.map((stu) => {
      const st = statuses[stu.id] || "Present";
      return {
        id: `att-${date}-${stu.id}`,
        ownerId,
        date,
        batchId,
        studentId: stu.id,
        status: st,
        markedAt: nowIso,
        notifiedParent: st === "Absent" && settings.autoSendAbsentAlerts,
      };
    });

    if (records.length > 0) {
      await AttendanceModel.bulkWrite(
        records.map((rec) => ({
          updateOne: {
            filter: { date: rec.date, batchId: rec.batchId, studentId: rec.studentId },
            update: {
              $setOnInsert: {
                id: rec.id,
                ownerId: rec.ownerId,
                date: rec.date,
                batchId: rec.batchId,
                studentId: rec.studentId,
              },
              $set: {
                ownerId: rec.ownerId,
                status: rec.status,
                markedAt: rec.markedAt,
                notifiedParent: rec.notifiedParent,
              },
            },
            upsert: true,
          },
        }))
      );
    }

    const absentStudents = batchStudents.filter(
      (s) => (statuses[s.id] || "Present") === "Absent"
    );
    const studentsToNotify = absentStudents.filter((s) => !alreadyNotified.has(s.id));
    const cumulativeStatsByStudent = settings.autoSendAbsentAlerts
      ? await getCumulativeAttendanceMap(studentsToNotify.map((s) => s.id))
      : new Map();

    const sentLogs = settings.autoSendAbsentAlerts
      ? await Promise.all(
          studentsToNotify.map(async (stu, idx) => {
            const stats = cumulativeStatsByStudent.get(stu.id) ?? {
              total: 1,
              attended: 0,
              absent: 1,
              percentage: 0,
            };
            const content = buildAbsentAlertContent({
              parentName: stu.parentName,
              studentName: stu.name,
              batchName: batch?.name ?? "class",
              dateLabel: formatIndianDate(date),
              timing: batch?.timing ?? "Class time",
              instituteName: settings.instituteName,
              stats,
            });
            const delivery = await sendWhatsAppMessage({
              toPhone: stu.parentPhone,
              body: content,
              messageType: "Student Absent Alert",
              templateParams: [
                stu.parentName,
                stu.name,
                batch?.name ?? "class",
                formatIndianDate(date),
                `${stats.percentage}%`,
              ],
            });
            return {
              id: `wa-${Date.now()}-${idx}`,
              ownerId,
              studentId: stu.id,
              parentName: stu.parentName,
              parentPhone: stu.parentPhone,
              messageType: "Student Absent Alert",
              content,
              timestamp: nowIso,
              ...delivery,
            };
          })
        )
      : [];

    if (sentLogs.length > 0) {
      await WhatsAppLogModel.insertMany(sentLogs);
    }
    const whatsappUsedThisMonth = await incrementWhatsAppUsage(sentLogs.length, ownerId);
    const savedRecords = await AttendanceModel.find({
      batchId,
      date,
      ...ownerFilter,
    }).lean();

    return res.json({
      records: stripMongoIds(savedRecords),
      presentCount: batchStudents.length - absentStudents.length,
      absentCount: absentStudents.length,
      sentLogs,
      whatsappUsedThisMonth,
    });
  })
);

export default router;
