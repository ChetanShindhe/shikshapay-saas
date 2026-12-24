import { Router } from "express";
import { INITIAL_TEACHER_SETTINGS } from "../data/seedData.js";
import { requireAuth } from "../middleware/auth.js";
import { asyncHandler } from "../middleware/errorHandler.js";
import {
  AttendanceModel,
  MandateModel,
  PaymentModel,
  StudentModel,
  stripMongoIds,
} from "../models/index.js";
import { getDefaultBillingMonth, getTodayISO } from "../utils/format.js";
import { ensureDatabaseSeeded } from "../utils/seed.js";
import { getConfigData } from "../utils/storeHelpers.js";

const router = Router();
router.use(requireAuth(["teacher", "admin"]));

router.get(
  "/",
  asyncHandler(async (_req, res) => {
    await ensureDatabaseSeeded();
    const docs = await StudentModel.find({}).sort({ joinedDate: 1 }).lean();
    return res.json({ students: stripMongoIds(docs) });
  })
);

router.post(
  "/",
  asyncHandler(async (req, res) => {
    await ensureDatabaseSeeded();

    const body = req.body ?? {};
    const name = body.name?.trim();
    const parentName = body.parentName?.trim();
    const parentPhone = body.parentPhone?.trim();
    const batchId = body.batchId?.trim();

    if (!name || !parentName || !parentPhone || !batchId) {
      return res
        .status(400)
        .json({ error: "Student name, parent name, phone, and batch are required." });
    }

    const settings = await getConfigData("teacher_settings", INITIAL_TEACHER_SETTINGS);
    const activeYear = settings.academicYear || String(new Date().getFullYear());
    const receiptPrefix = settings.receiptPrefix || `RCPT-${activeYear}`;
    const billingMonth =
      settings.currentBillingMonth || getDefaultBillingMonth(activeYear);

    const id = `stu-${Date.now()}`;
    const slugBase = name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
    const slug = `${slugBase || "student"}-${id.slice(-4)}`;
    const autoPayStatus = body.autoPayStatus ?? "Pending";
    const paymentStatus = body.paymentStatus ?? "Pending";
    const monthlyFee = Number(body.monthlyFee ?? 2500);
    const billingDate = Number(body.billingDate ?? 5);
    const today = getTodayISO();
    const mandateCode = `MNDT-${activeYear}-${Math.floor(1000 + Math.random() * 9000)}`;

    const studentPayload = {
      id,
      slug,
      name,
      parentName,
      parentPhone,
      batchId,
      monthlyFee,
      billingDate,
      autoPayStatus,
      paymentStatus,
      mandateId: autoPayStatus !== "Not Set" ? mandateCode : undefined,
      joinedDate: today,
    };

    const paymentPayload = {
      id: `pay-${Date.now()}`,
      receiptNo: `${receiptPrefix}-${String(Date.now()).slice(-6)}`,
      studentId: id,
      billingMonth,
      amount: monthlyFee,
      paymentDate: paymentStatus === "Paid" ? today : "-",
      method: autoPayStatus === "Active" ? "UPI AutoPay" : "UPI Manual",
      status: paymentStatus,
    };

    const mandatePayload =
      autoPayStatus !== "Not Set"
        ? {
            id: `m-${Date.now()}`,
            mandateId: mandateCode,
            studentId: id,
            monthlyAmount: monthlyFee,
            billingDate,
            status: autoPayStatus,
            createdAt: today,
          }
        : null;

    await Promise.all([
      StudentModel.create(studentPayload),
      PaymentModel.create(paymentPayload),
      mandatePayload ? MandateModel.create(mandatePayload) : Promise.resolve(),
    ]);

    return res.status(201).json({
      student: studentPayload,
      payment: paymentPayload,
      mandate: mandatePayload,
    });
  })
);

router.patch(
  "/:id",
  asyncHandler(async (req, res) => {
    await ensureDatabaseSeeded();

    const patch = { ...(req.body ?? {}) };
    delete patch.id;
    delete patch.slug;

    const updated = await StudentModel.findOneAndUpdate(
      { id: req.params.id },
      { $set: patch },
      { new: true }
    );

    if (!updated) {
      return res.status(404).json({ error: "Student not found." });
    }

    return res.json({ student: updated.toJSON() });
  })
);

router.delete(
  "/:id",
  asyncHandler(async (req, res) => {
    await ensureDatabaseSeeded();

    const deleted = await StudentModel.findOneAndDelete({ id: req.params.id });
    if (!deleted) {
      return res.status(404).json({ error: "Student not found." });
    }

    await Promise.all([
      AttendanceModel.deleteMany({ studentId: req.params.id }),
      PaymentModel.deleteMany({ studentId: req.params.id }),
      MandateModel.deleteMany({ studentId: req.params.id }),
    ]);

    return res.json({ ok: true, id: req.params.id });
  })
);

export default router;
