import { Router } from "express";
import { requireAuth } from "../middleware/auth.js";
import { asyncHandler } from "../middleware/errorHandler.js";
import { BatchModel, StudentModel, WhatsAppLogModel } from "../models/index.js";
import { buildAbsentAlertContent, getCumulativeAttendanceMap } from "../utils/attendanceStats.js";
import { formatIndianDate } from "../utils/format.js";
import { ensureDatabaseSeeded } from "../utils/seed.js";
import {
  buildOwnerFilter,
  getTeacherSettings,
  getWorkspaceOwnerId,
  incrementWhatsAppUsage,
} from "../utils/storeHelpers.js";
import { createAndSendWhatsAppLog, getWhatsAppConfig } from "../utils/whatsappSender.js";

const router = Router();

const WEBHOOK_STATUS_MAP = {
  sent: "Sent",
  delivered: "Delivered",
  read: "Read",
  failed: "Failed",
};

router.get("/webhook", (req, res) => {
  const mode = req.query["hub.mode"];
  const token = req.query["hub.verify_token"];
  const challenge = req.query["hub.challenge"];
  const cfg = getWhatsAppConfig();

  if (mode === "subscribe" && cfg.verifyToken && token === cfg.verifyToken) {
    return res.status(200).send(typeof challenge === "string" ? challenge : "");
  }
  return res.status(403).json({ error: "WhatsApp webhook verification failed." });
});

router.post(
  "/webhook",
  asyncHandler(async (req, res) => {
    const entries = Array.isArray(req.body?.entry) ? req.body.entry : [];
    const updates = [];

    for (const entry of entries) {
      const changes = Array.isArray(entry?.changes) ? entry.changes : [];
      for (const change of changes) {
        const statuses = Array.isArray(change?.value?.statuses) ? change.value.statuses : [];
        for (const st of statuses) {
          const mapped = WEBHOOK_STATUS_MAP[st?.status];
          if (st?.id && mapped) {
            const errTitle = st?.errors?.[0]?.title;
            updates.push(
              WhatsAppLogModel.updateOne(
                { providerMessageId: st.id },
                {
                  $set: {
                    status: mapped,
                    ...(errTitle ? { errorDetail: errTitle } : {}),
                  },
                }
              )
            );
          }
        }
      }
    }

    if (updates.length > 0) {
      await Promise.all(updates);
    }

    return res.status(200).json({ ok: true });
  })
);

router.get(
  "/status",
  requireAuth(["teacher", "admin"]),
  (_req, res) => {
    const cfg = getWhatsAppConfig();
    return res.json({
      cloudApiConfigured: cfg.cloudApiConfigured,
      apiVersion: cfg.apiVersion,
      webhookConfigured: Boolean(cfg.verifyToken),
    });
  }
);

router.post(
  "/send",
  requireAuth(["teacher", "admin"]),
  asyncHandler(async (req, res) => {
    await ensureDatabaseSeeded();

    const ownerId = getWorkspaceOwnerId(req.user);
    const ownerFilter = buildOwnerFilter(ownerId);
    const { studentId, messageType, customContent } = req.body ?? {};
    if (!studentId || !messageType) {
      return res.status(400).json({ error: "studentId and messageType are required." });
    }

    const student = await StudentModel.findOne({ id: studentId, ...ownerFilter }).lean();
    if (!student) {
      return res.status(404).json({ error: "Student not found." });
    }

    const [batch, settings, statsMap] = await Promise.all([
      BatchModel.findOne({ id: student.batchId, ...ownerFilter }).lean(),
      getTeacherSettings(req.user),
      messageType === "Student Absent Alert" && !customContent
        ? getCumulativeAttendanceMap([student.id])
        : Promise.resolve(new Map()),
    ]);

    const cumulativeStats = statsMap.get(student.id) ?? {
      total: 1,
      attended: 0,
      absent: 1,
      percentage: 0,
    };

    const defaultBodies = {
      "Student Absent Alert": buildAbsentAlertContent({
        parentName: student.parentName,
        studentName: student.name,
        batchName: batch?.name ?? "class",
        dateLabel: formatIndianDate(new Date().toISOString().slice(0, 10)),
        timing: batch?.timing ?? "Class time",
        instituteName: settings.instituteName,
        stats: cumulativeStats,
      }),
      "Fee Reminder": `Namaste ${student.parentName} ji, friendly reminder that monthly fee of ₹${student.monthlyFee.toLocaleString(
        "en-IN"
      )} for ${student.name} is scheduled for ${student.billingDate}th.`,
      "Payment Confirmation": `Thank you ${student.parentName} ji! Fee payment of ₹${student.monthlyFee.toLocaleString(
        "en-IN"
      )} for ${student.name} has been confirmed at ${settings.instituteName}.`,
      "AutoPay Mandate Link": `Namaste ${student.parentName} ji, please approve your UPI AutoPay mandate for ${student.name} using your Parent Portal link.`,
    };

    const content = customContent || defaultBodies[messageType] || "";
    const log = await createAndSendWhatsAppLog({
      id: `wa-${Date.now()}`,
      ownerId,
      studentId: student.id,
      parentName: student.parentName,
      parentPhone: student.parentPhone,
      messageType,
      content,
      timestamp: new Date().toISOString(),
      templateParams: [student.parentName, student.name, content],
    });
    const whatsappUsedThisMonth = await incrementWhatsAppUsage(1, ownerId);

    return res.status(201).json({ log, whatsappUsedThisMonth });
  })
);

export default router;
