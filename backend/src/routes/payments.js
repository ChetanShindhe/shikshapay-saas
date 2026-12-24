import { Router } from "express";
import { INITIAL_TEACHER_SETTINGS } from "../data/seedData.js";
import { requireAuth } from "../middleware/auth.js";
import { asyncHandler } from "../middleware/errorHandler.js";
import { PaymentModel, StudentModel, stripMongoIds } from "../models/index.js";
import { getTodayISO } from "../utils/format.js";
import { attachPaymentSseStream, broadcastPaymentEvent } from "../utils/realtimeHub.js";
import { ensureDatabaseSeeded } from "../utils/seed.js";
import { getConfigData, incrementWhatsAppUsage } from "../utils/storeHelpers.js";
import { createAndSendWhatsAppLog } from "../utils/whatsappSender.js";

const router = Router();
router.use(requireAuth(["teacher", "admin"]));

router.get("/stream", (req, res) => {
  attachPaymentSseStream(req, res, null);
});

router.post(
  "/:id/mark-paid",
  asyncHandler(async (req, res) => {
    await ensureDatabaseSeeded();

    const method = req.body?.method ?? "UPI Manual";
    const today = getTodayISO();
    const rawRef = typeof req.body?.transactionRef === "string" ? req.body.transactionRef.trim() : "";
    const transactionRef =
      rawRef || `UPI/${Math.floor(434000000000 + Math.random() * 99999999)}`;

    const payment = await PaymentModel.findOneAndUpdate(
      { id: req.params.id },
      {
        $set: {
          status: "Paid",
          paymentDate: today,
          method,
          transactionRef,
        },
      },
      { new: true }
    ).lean();

    if (!payment) {
      return res.status(404).json({ error: "Payment record not found." });
    }

    const student = await StudentModel.findOneAndUpdate(
      { id: payment.studentId },
      { $set: { paymentStatus: "Paid" } },
      { new: true }
    ).lean();

    const settings = await getConfigData("teacher_settings", INITIAL_TEACHER_SETTINGS);

    let log = null;
    if (student && settings.autoSendPaymentReceipts) {
      const content = `Thank you ${student.parentName} ji! Tuition fee of ₹${payment.amount.toLocaleString(
        "en-IN"
      )} for ${student.name} (${payment.billingMonth}) has been received via ${method}. Receipt #${
        payment.receiptNo
      } is ready.`;
      log = await createAndSendWhatsAppLog({
        id: `wa-${Date.now()}`,
        studentId: student.id,
        parentName: student.parentName,
        parentPhone: student.parentPhone,
        messageType: "Payment Confirmation",
        content,
        timestamp: new Date().toISOString(),
        templateParams: [student.parentName, student.name, `₹${payment.amount}`, payment.receiptNo],
      });
      await incrementWhatsAppUsage(1);
    }

    const cleanPayment = stripMongoIds([payment])[0];
    const cleanStudent = student ? stripMongoIds([student])[0] : null;
    broadcastPaymentEvent({
      type: "payment_updated",
      studentId: payment.studentId,
      payment: cleanPayment,
      student: cleanStudent,
    });

    return res.json({
      payment: cleanPayment,
      log,
    });
  })
);

router.post(
  "/remind",
  asyncHandler(async (req, res) => {
    await ensureDatabaseSeeded();

    const student = await StudentModel.findOne({ id: req.body?.studentId }).lean();
    if (!student) {
      return res.status(404).json({ error: "Student not found." });
    }

    const amount = Number(req.body?.amount ?? student.monthlyFee);
    const settings = await getConfigData("teacher_settings", INITIAL_TEACHER_SETTINGS);

    const content = `Namaste ${student.parentName} ji, gentle reminder: monthly tuition fee of ₹${amount.toLocaleString(
      "en-IN"
    )} for ${student.name} is due at ${settings.instituteName}. Pay easily via your Parent Portal link.`;
    const log = await createAndSendWhatsAppLog({
      id: `wa-${Date.now()}`,
      studentId: student.id,
      parentName: student.parentName,
      parentPhone: student.parentPhone,
      messageType: "Fee Reminder",
      content,
      timestamp: new Date().toISOString(),
      templateParams: [student.parentName, student.name, `₹${amount}`],
    });
    const whatsappUsedThisMonth = await incrementWhatsAppUsage(1);

    return res.status(201).json({ log, whatsappUsedThisMonth });
  })
);

export default router;
