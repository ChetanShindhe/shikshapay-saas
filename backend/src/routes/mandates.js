import { Router } from "express";
import { INITIAL_TEACHER_SETTINGS } from "../data/seedData.js";
import { requireAuth } from "../middleware/auth.js";
import { asyncHandler } from "../middleware/errorHandler.js";
import { MandateModel, StudentModel } from "../models/index.js";
import { getTodayISO } from "../utils/format.js";
import { ensureDatabaseSeeded } from "../utils/seed.js";
import { getConfigData, incrementWhatsAppUsage } from "../utils/storeHelpers.js";
import { createAndSendWhatsAppLog } from "../utils/whatsappSender.js";

const router = Router();
router.use(requireAuth(["teacher", "admin"]));

router.post(
  "/generate",
  asyncHandler(async (req, res) => {
    await ensureDatabaseSeeded();

    const student = await StudentModel.findOne({ id: req.body?.studentId });
    if (!student) {
      return res.status(404).json({ error: "Student not found." });
    }

    const settings = await getConfigData("teacher_settings", INITIAL_TEACHER_SETTINGS);
    const activeYear = settings.academicYear || String(new Date().getFullYear());
    const monthlyAmount = Number(req.body?.monthlyAmount ?? student.monthlyFee);
    const billingDate = Number(req.body?.billingDate ?? student.billingDate);
    const code = `MNDT-${activeYear}-${Math.floor(1000 + Math.random() * 9000)}`;
    const portalPath = `/parent/${student.slug}`;

    const existing = await MandateModel.findOne({ studentId: student.id });
    let mandate;

    if (existing) {
      existing.mandateId = code;
      existing.monthlyAmount = monthlyAmount;
      existing.billingDate = billingDate;
      existing.status = "Pending";
      await existing.save();
      mandate = existing.toJSON();
    } else {
      mandate = {
        id: `m-${Date.now()}`,
        mandateId: code,
        studentId: student.id,
        monthlyAmount,
        billingDate,
        status: "Pending",
        createdAt: getTodayISO(),
      };
      await MandateModel.create(mandate);
    }

    student.autoPayStatus = "Pending";
    student.mandateId = code;
    student.monthlyFee = monthlyAmount;
    student.billingDate = billingDate;
    await student.save();

    const content = `Namaste ${student.parentName} ji, enable effortless monthly UPI AutoPay of ₹${monthlyAmount.toLocaleString(
      "en-IN"
    )} (billed on ${billingDate}th) for ${student.name} via ${settings.instituteName}: ${portalPath}`;

    const log = await createAndSendWhatsAppLog({
      id: `wa-${Date.now()}`,
      studentId: student.id,
      parentName: student.parentName,
      parentPhone: student.parentPhone,
      messageType: "AutoPay Mandate Link",
      content,
      timestamp: new Date().toISOString(),
      templateParams: [student.parentName, student.name, `₹${monthlyAmount}`, portalPath],
    });
    await incrementWhatsAppUsage(1);
    return res.status(201).json({ mandate, portalPath, log });
  })
);

router.patch(
  "/:id",
  asyncHandler(async (req, res) => {
    await ensureDatabaseSeeded();

    const { status, upiHandle } = req.body ?? {};
    if (!status) {
      return res.status(400).json({ error: "Mandate status is required." });
    }

    const updated = await MandateModel.findOneAndUpdate(
      { id: req.params.id },
      {
        $set: {
          status,
          ...(upiHandle !== undefined ? { upiHandle } : {}),
        },
      },
      { new: true }
    );

    if (!updated) {
      return res.status(404).json({ error: "Mandate not found." });
    }

    await StudentModel.updateOne(
      { id: updated.studentId },
      { $set: { autoPayStatus: status } }
    );

    return res.json({ mandate: updated.toJSON() });
  })
);

export default router;
