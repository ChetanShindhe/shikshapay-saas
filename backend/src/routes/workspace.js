import { Router } from "express";
import { INITIAL_ADMIN_SETTINGS, SUBSCRIPTION_PLANS } from "../data/seedData.js";
import { requireAuth } from "../middleware/auth.js";
import { asyncHandler } from "../middleware/errorHandler.js";
import {
  AdminTeacherModel,
  AdminTransactionModel,
  AttendanceModel,
  BatchModel,
  InternalExamModel,
  MandateModel,
  PaymentModel,
  PlanModel,
  StudentModel,
  TimetableEntryModel,
  UserModel,
  WhatsAppLogModel,
  stripMongoIds,
} from "../models/index.js";
import { getDefaultBillingMonth, getTodayISO } from "../utils/format.js";
import { ensureDatabaseSeeded, resetDatabaseToSeed } from "../utils/seed.js";
import {
  buildOwnerFilter,
  getConfigData,
  getFullWorkspaceState,
  getTeacherSettings,
  getTeacherSettingsKey,
  getTeacherSubscription,
  getTeacherSubscriptionKey,
  getWorkspaceOwnerId,
  setConfigData,
} from "../utils/storeHelpers.js";
import {
  buildSubscriptionReceiptMessage,
  createAndSendWhatsAppLog,
} from "../utils/whatsappSender.js";

const router = Router();

router.get(
  "/plans",
  asyncHandler(async (_req, res) => {
    await ensureDatabaseSeeded();
    const plans = await PlanModel.find({}).sort({ price: 1 }).lean();
    return res.json({ plans: plans.length > 0 ? stripMongoIds(plans) : SUBSCRIPTION_PLANS });
  })
);

router.get(
  "/state",
  requireAuth(["teacher", "admin"]),
  asyncHandler(async (req, res) => {
    const state = await getFullWorkspaceState(req.user);
    return res.json(state);
  })
);

router.post(
  "/reset",
  requireAuth(["teacher", "admin"]),
  asyncHandler(async (req, res) => {
    const ownerId = getWorkspaceOwnerId(req.user);
    if (req.user.role === "admin") {
      await resetDatabaseToSeed();
    } else {
      const ownerFilter = buildOwnerFilter(ownerId);
      await Promise.all([
        AttendanceModel.deleteMany(ownerFilter),
        PaymentModel.deleteMany(ownerFilter),
        MandateModel.deleteMany(ownerFilter),
        TimetableEntryModel.deleteMany(ownerFilter),
        WhatsAppLogModel.deleteMany(ownerFilter),
        StudentModel.deleteMany(ownerFilter),
        BatchModel.deleteMany(ownerFilter),
        InternalExamModel.deleteMany(ownerFilter),
      ]);
    }
    const state = await getFullWorkspaceState(req.user);
    return res.json(state);
  })
);

router.patch(
  "/settings",
  requireAuth(["teacher", "admin"]),
  asyncHandler(async (req, res) => {
    await ensureDatabaseSeeded();
    const ownerId = getWorkspaceOwnerId(req.user);
    const current = await getTeacherSettings(req.user);
    const rawCode = req.body?.collegeCode;
    const normalizedCode =
      typeof rawCode === "string"
        ? rawCode.trim().toUpperCase()
        : (current.collegeCode || "");
    const next = {
      ...current,
      ...(req.body ?? {}),
      collegeCode: normalizedCode,
    };
    await setConfigData(getTeacherSettingsKey(ownerId), next);

    if (ownerId) {
      const userPatch = {};
      if (next.instituteName) userPatch.instituteName = next.instituteName;
      if (typeof next.collegeCode === "string") userPatch.collegeCode = next.collegeCode;
      if (typeof next.instituteCity === "string") userPatch.city = next.instituteCity;
      if (Object.keys(userPatch).length > 0) {
        await UserModel.updateOne({ id: ownerId }, { $set: userPatch });
        if (next.instituteName) {
          await AdminTeacherModel.updateMany(
            { ownerId },
            { $set: { instituteName: next.instituteName, city: next.instituteCity || "" } }
          );
        }
      }
    }

    return res.json({ settings: next });
  })
);

router.post(
  "/subscription",
  requireAuth(["teacher", "admin"]),
  asyncHandler(async (req, res) => {
    await ensureDatabaseSeeded();
    const ownerId = getWorkspaceOwnerId(req.user);
    const { planId, status, utr, payerUpi, paymentMethod, whatsappPhone } = req.body ?? {};
    const current = await getTeacherSubscription(ownerId);

    let next = current;
    let recordedTransaction = null;
    let createdInvoice = null;
    let whatsappLog = null;

    if (planId) {
      const plan =
        (await PlanModel.findOne({ id: planId }).lean()) ??
        SUBSCRIPTION_PLANS.find((p) => p.id === planId);
      if (!plan) {
        return res.status(404).json({ error: "Plan not found." });
      }

      let formattedRef;
      let resolvedMethod = "Free Trial";

      if (plan.price > 0) {
        const adminSettings = await getConfigData("admin_settings", INITIAL_ADMIN_SETTINGS);
        const hasOwnerQr = Boolean(String(adminSettings?.platformPhonepeQrUrl || "").trim());
        if (!hasOwnerQr) {
          return res.status(400).json({
            error:
              "App creator has not uploaded the PhonePe QR code yet. Sign in as App Creator (Super Admin) to upload it first.",
          });
        }

        const cleanedUtr = typeof utr === "string" ? utr.trim() : "";
        if (!/^[A-Za-z0-9/_-]{8,35}$/.test(cleanedUtr)) {
          return res.status(400).json({
            error: "Please pay via PhonePe QR and enter a valid 12-digit UTR / UPI reference number.",
          });
        }
        formattedRef = cleanedUtr.toUpperCase().startsWith("UTR/")
          ? cleanedUtr
          : `UTR/${cleanedUtr}`;

        const duplicateTx = await AdminTransactionModel.findOne({
          reference: formattedRef,
        }).lean();
        if (duplicateTx) {
          return res.status(409).json({
            error: "This UTR / transaction reference has already been used.",
          });
        }

        const cleanedPayer = typeof payerUpi === "string" ? payerUpi.trim() : "";
        const methodBase =
          typeof paymentMethod === "string" && paymentMethod.trim()
            ? paymentMethod.trim()
            : "PhonePe QR";
        resolvedMethod = cleanedPayer ? `${methodBase} (${cleanedPayer})` : methodBase;

        const txDoc = await AdminTransactionModel.create({
          id: `atx-${Date.now()}`,
          teacherName: req.user.name,
          instituteName: req.user.instituteName || req.user.name,
          type: "Subscription",
          amount: plan.price,
          date: getTodayISO(),
          status: "Success",
          reference: formattedRef,
        });
        recordedTransaction = txDoc.toJSON();

        const teacherMatchClauses = [{ ownerId }];
        if (req.user.username) {
          teacherMatchClauses.push({ username: req.user.username.toLowerCase() });
        }
        if (req.user.email) {
          teacherMatchClauses.push({ email: req.user.email.toLowerCase() });
        }
        await AdminTeacherModel.updateOne(
          { $or: teacherMatchClauses },
          { $set: { planId, status: "Active" } }
        );
      }

      const nowTs = Date.now();
      const todayISO = getTodayISO();
      const nextRenewal = new Date();
      nextRenewal.setMonth(nextRenewal.getMonth() + 1);
      const nextRenewalISO = nextRenewal.toISOString().slice(0, 10);
      const receiptNo = `SUB-${String(nowTs).slice(-6)}`;

      createdInvoice = {
        id: `inv-${nowTs}`,
        receiptNo,
        date: todayISO,
        planName: plan.name,
        amount: plan.price,
        status: "Paid",
        method: resolvedMethod,
        renewalDate: nextRenewalISO,
        ...(formattedRef ? { transactionRef: formattedRef } : {}),
      };

      const teacherSettings = await getTeacherSettings(req.user);
      const rawPhone =
        typeof whatsappPhone === "string" && whatsappPhone.trim()
          ? whatsappPhone.trim()
          : teacherSettings?.phone || req.user.phone || "";
      const phoneDigits = String(rawPhone).replace(/\D/g, "");

      if (plan.price > 0 && phoneDigits.length >= 10) {
        const receiptContent = buildSubscriptionReceiptMessage({
          teacherName: req.user.name,
          instituteName: teacherSettings?.instituteName || req.user.instituteName || req.user.name,
          planName: plan.name,
          amount: plan.price,
          receiptNo,
          paymentDate: todayISO,
          renewalDate: nextRenewalISO,
          method: resolvedMethod,
          transactionRef: formattedRef,
        });

        whatsappLog = await createAndSendWhatsAppLog({
          id: `wa-sub-${nowTs}`,
          ownerId,
          studentId: req.user.id,
          parentName: req.user.name,
          parentPhone: phoneDigits.slice(-10),
          messageType: "Payment Confirmation",
          content: receiptContent,
          timestamp: new Date().toISOString(),
          templateParams: [
            req.user.name,
            plan.name,
            `₹${Number(plan.price).toLocaleString("en-IN")}`,
            receiptNo,
          ],
        });
      }

      next = {
        ...current,
        planId,
        status: plan.price === 0 ? "Trialing" : "Active",
        renewalDate: nextRenewalISO,
        whatsappUsedThisMonth:
          (current.whatsappUsedThisMonth ?? 0) + (whatsappLog ? 1 : 0),
        billingHistory: [createdInvoice, ...current.billingHistory],
      };
    } else if (status) {
      if (!["Active", "Trialing", "Past Due", "Cancelled"].includes(status)) {
        return res.status(400).json({ error: "Invalid subscription status." });
      }
      next = { ...current, status };
    } else {
      return res.status(400).json({ error: "Provide planId or status to update subscription." });
    }

    await setConfigData(getTeacherSubscriptionKey(ownerId), next);
    return res.json({
      subscription: next,
      invoice: createdInvoice,
      transaction: recordedTransaction,
      whatsappLog,
    });
  })
);

function buildYearBatchName(name, targetYear) {
  const cleaned = String(name || "").replace(/\s*\(20\d{2}\)\s*$/i, "").trim();
  return `${cleaned} (${targetYear})`;
}

router.post(
  "/rollover",
  requireAuth(["teacher", "admin"]),
  asyncHandler(async (req, res) => {
    await ensureDatabaseSeeded();

    const ownerId = getWorkspaceOwnerId(req.user);
    const ownerFilter = buildOwnerFilter(ownerId);
    const currentSettings = await getTeacherSettings(req.user);
    const currentYearNum = Number(currentSettings.academicYear) || new Date().getFullYear();
    const rawTargetYear =
      typeof req.body?.targetYear === "string" || typeof req.body?.targetYear === "number"
        ? String(req.body.targetYear).trim()
        : String(currentYearNum + 1);

    if (!/^20\d{2}$/.test(rawTargetYear)) {
      return res.status(400).json({ error: "Enter a valid 4-digit target year (e.g. 2027)." });
    }

    const mode = req.body?.mode === "carry_forward" ? "carry_forward" : "fresh";
    const keepScheduleTemplates = req.body?.keepScheduleTemplates !== false;
    const startBillingMonth =
      typeof req.body?.startBillingMonth === "string" && req.body.startBillingMonth.trim()
        ? req.body.startBillingMonth.trim()
        : getDefaultBillingMonth(rawTargetYear);

    const oldPrefix = currentSettings.receiptPrefix || `RCPT-${currentYearNum}`;
    const nextReceiptPrefix = /20\d{2}/.test(oldPrefix)
      ? oldPrefix.replace(/20\d{2}/g, rawTargetYear)
      : `RCPT-${rawTargetYear}`;

    const today = getTodayISO();
    const existingBatches = await BatchModel.find(ownerFilter).sort({ createdAt: 1 }).lean();

    let nextBatchesCount = 0;
    let nextStudentsCount = 0;

    if (mode === "fresh") {
      await Promise.all([
        AttendanceModel.deleteMany(ownerFilter),
        PaymentModel.deleteMany(ownerFilter),
        MandateModel.deleteMany(ownerFilter),
        WhatsAppLogModel.deleteMany(ownerFilter),
        StudentModel.deleteMany(ownerFilter),
        BatchModel.deleteMany(ownerFilter),
        InternalExamModel.deleteMany(ownerFilter),
      ]);

      if (keepScheduleTemplates && existingBatches.length > 0) {
        const oldToNewBatchId = new Map();
        const clonedBatches = existingBatches.map((batch, idx) => {
          const newId = `batch-${rawTargetYear}-${idx + 1}-${Date.now()}`;
          oldToNewBatchId.set(batch.id, newId);
          return {
            id: newId,
            ownerId,
            name: buildYearBatchName(batch.name, rawTargetYear),
            subject: batch.subject,
            grade: batch.grade,
            timing: batch.timing,
            teacherName: batch.teacherName,
            defaultFee: batch.defaultFee,
            days: Array.isArray(batch.days) && batch.days.length > 0 ? batch.days : ["Mon", "Wed", "Fri", "Sat"],
            academicYear: rawTargetYear,
            createdAt: today,
          };
        });
        await BatchModel.insertMany(clonedBatches);
        nextBatchesCount = clonedBatches.length;

        for (const [oldId, newId] of oldToNewBatchId.entries()) {
          await TimetableEntryModel.updateMany(
            { ...ownerFilter, batchId: oldId },
            { $set: { batchId: newId } }
          );
        }
      } else {
        await TimetableEntryModel.deleteMany(ownerFilter);
      }
    } else {
      const existingStudents = await StudentModel.find(ownerFilter).sort({ joinedDate: 1 }).lean();
      await Promise.all([
        AttendanceModel.deleteMany(ownerFilter),
        WhatsAppLogModel.deleteMany(ownerFilter),
      ]);

      for (const batch of existingBatches) {
        await BatchModel.updateOne(
          { id: batch.id, ...ownerFilter },
          {
            $set: {
              name: buildYearBatchName(batch.name, rawTargetYear),
              academicYear: rawTargetYear,
            },
          }
        );
      }
      nextBatchesCount = existingBatches.length;

      if (existingStudents.length > 0) {
        await StudentModel.updateMany(ownerFilter, { $set: { paymentStatus: "Pending" } });
        const baseTs = Date.now();
        const newPayments = existingStudents.map((stu, idx) => ({
          id: `pay-${rawTargetYear}-${baseTs}-${idx}`,
          ownerId,
          receiptNo: `${nextReceiptPrefix}-${String(baseTs + idx).slice(-6)}`,
          studentId: stu.id,
          billingMonth: startBillingMonth,
          amount: stu.monthlyFee,
          paymentDate: "-",
          method: stu.autoPayStatus === "Active" ? "UPI AutoPay" : "UPI Manual",
          status: "Pending",
        }));
        await PaymentModel.insertMany(newPayments);
        nextStudentsCount = existingStudents.length;
      }
    }

    await setConfigData(getTeacherSettingsKey(ownerId), {
      ...currentSettings,
      academicYear: rawTargetYear,
      currentBillingMonth: startBillingMonth,
      receiptPrefix: nextReceiptPrefix,
    });

    const state = await getFullWorkspaceState(req.user);
    return res.json({
      ...state,
      rolloverSummary: {
        targetYear: rawTargetYear,
        mode,
        batchesCount: nextBatchesCount,
        studentsCount: nextStudentsCount,
        startBillingMonth,
      },
    });
  })
);

export default router;
