import { Router } from "express";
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
import {
  buildOwnerFilter,
  getTeacherSettings,
  getWorkspaceOwnerId,
} from "../utils/storeHelpers.js";

const router = Router();
router.use(requireAuth(["teacher", "admin"]));

router.get(
  "/",
  asyncHandler(async (req, res) => {
    await ensureDatabaseSeeded();
    const ownerId = getWorkspaceOwnerId(req.user);
    const docs = await StudentModel.find(buildOwnerFilter(ownerId))
      .sort({ joinedDate: 1 })
      .lean();
    return res.json({ students: stripMongoIds(docs) });
  })
);

router.post(
  "/",
  asyncHandler(async (req, res) => {
    await ensureDatabaseSeeded();

    const ownerId = getWorkspaceOwnerId(req.user);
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

    const feeType = body.feeType === "yearly" ? "yearly" : "monthly";
    const billingDate = Number(body.billingDate ?? 5);
    const studentBillingMonth =
      feeType === "yearly" ? Number(body.billingMonth) : undefined;

    if (
      !Number.isInteger(billingDate) ||
      billingDate < 1 ||
      billingDate > 28
    ) {
      return res
        .status(400)
        .json({ error: "Billing date must be between 1 and 28." });
    }

    if (
      feeType === "yearly" &&
      (!Number.isInteger(studentBillingMonth) ||
        studentBillingMonth < 1 ||
        studentBillingMonth > 12)
    ) {
      return res
        .status(400)
        .json({ error: "Billing month is required for yearly fee." });
    }

    const settings = await getTeacherSettings(req.user);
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
    const today = getTodayISO();
    const mandateCode = `MNDT-${activeYear}-${Math.floor(1000 + Math.random() * 9000)}`;

    const studentPayload = {
      id,
      ownerId,
      slug,
      name,
      parentName,
      parentPhone,
      batchId,
      monthlyFee,
      feeType,
      billingDate,
      billingMonth: studentBillingMonth,
      autoPayStatus,
      paymentStatus,
      mandateId: autoPayStatus !== "Not Set" ? mandateCode : undefined,
      joinedDate: today,
    };

    const paymentPayload = {
      id: `pay-${Date.now()}`,
      ownerId,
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
            ownerId,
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

    const ownerId = getWorkspaceOwnerId(req.user);
    const patch = { ...(req.body ?? {}) };
    delete patch.id;
    delete patch.slug;
    delete patch.ownerId;

    if (patch.feeType && !["monthly", "yearly"].includes(patch.feeType)) {
      return res.status(400).json({ error: "Invalid fee type." });
    }

    if (patch.feeType === "monthly") {
      patch.billingMonth = undefined;
    }

    const updated = await StudentModel.findOneAndUpdate(
      { id: req.params.id, ...buildOwnerFilter(ownerId) },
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

    const ownerId = getWorkspaceOwnerId(req.user);
    const ownerFilter = buildOwnerFilter(ownerId);
    const deleted = await StudentModel.findOneAndDelete({
      id: req.params.id,
      ...ownerFilter,
    });
    if (!deleted) {
      return res.status(404).json({ error: "Student not found." });
    }

    await Promise.all([
      AttendanceModel.deleteMany({ studentId: req.params.id, ...ownerFilter }),
      PaymentModel.deleteMany({ studentId: req.params.id, ...ownerFilter }),
      MandateModel.deleteMany({ studentId: req.params.id, ...ownerFilter }),
    ]);

    return res.json({ ok: true, id: req.params.id });
  })
);

export default router;
