import { Router } from "express";
import { asyncHandler } from "../middleware/errorHandler.js";
import {
  AttendanceModel,
  BatchModel,
  MandateModel,
  PaymentModel,
  StudentModel,
  stripMongoIds,
} from "../models/index.js";
import { getDefaultBillingMonth, getTodayISO } from "../utils/format.js";
import { attachPaymentSseStream, broadcastPaymentEvent } from "../utils/realtimeHub.js";
import { ensureDatabaseSeeded } from "../utils/seed.js";
import {
  buildOwnerFilter,
  getTeacherSettings,
  incrementWhatsAppUsage,
} from "../utils/storeHelpers.js";
import {
  buildPaymentReceiptMessage,
  createAndSendWhatsAppLog,
} from "../utils/whatsappSender.js";

const router = Router();

router.get(
  "/:token/stream",
  asyncHandler(async (req, res) => {
    await ensureDatabaseSeeded();
    const token = decodeURIComponent(req.params.token);
    const studentDoc = await StudentModel.findOne(
      { $or: [{ slug: token }, { id: token }] },
      { id: 1, _id: 0 }
    ).lean();

    if (!studentDoc) {
      return res.status(404).json({ error: "Parent portal link not found." });
    }

    attachPaymentSseStream(req, res, studentDoc.id);
  })
);

router.get(
  "/:token",
  asyncHandler(async (req, res) => {
    await ensureDatabaseSeeded();

    const token = decodeURIComponent(req.params.token);
    const studentDoc = await StudentModel.findOne({
      $or: [{ slug: token }, { id: token }],
    }).lean();

    if (!studentDoc) {
      return res.status(404).json({ error: "Parent portal link not found." });
    }

    const ownerId = studentDoc.ownerId || "";
    const ownerFilter = buildOwnerFilter(ownerId);

    const [batchDoc, mandateDoc, attendanceDocs, paymentDocs, allStudents, settings] =
      await Promise.all([
        BatchModel.findOne({ id: studentDoc.batchId, ...ownerFilter }).lean(),
        MandateModel.findOne({ studentId: studentDoc.id, ...ownerFilter }).lean(),
        AttendanceModel.find({ studentId: studentDoc.id, ...ownerFilter }).sort({ date: -1 }).lean(),
        PaymentModel.find({ studentId: studentDoc.id, ...ownerFilter }).sort({ paymentDate: -1 }).lean(),
        StudentModel.find(ownerFilter, { id: 1, slug: 1, name: 1, autoPayStatus: 1, _id: 0 }).lean(),
        getTeacherSettings(ownerId),
      ]);

    const [cleanStudent] = stripMongoIds([studentDoc]);
    const cleanBatch = batchDoc ? stripMongoIds([batchDoc])[0] : null;
    const cleanMandate = mandateDoc ? stripMongoIds([mandateDoc])[0] : null;

    return res.json({
      student: cleanStudent,
      batch: cleanBatch,
      mandate: cleanMandate,
      attendance: stripMongoIds(attendanceDocs),
      payments: stripMongoIds(paymentDocs),
      switcherStudents: allStudents,
      settings: {
        teacherName: settings.teacherName,
        teacherPhotoUrl: settings.teacherPhotoUrl ?? "",
        instituteName: settings.instituteName,
        instituteCity: settings.instituteCity,
        instituteAddress: settings.instituteAddress,
        phone: settings.phone,
        upiId: settings.upiId,
        upiNumber: settings.upiNumber ?? "",
        phonepeQrUrl: settings.phonepeQrUrl ?? "",
        academicYear: settings.academicYear ?? "2026",
        currentBillingMonth: settings.currentBillingMonth ?? "December 2026",
      },
    });
  })
);

router.post(
  "/:token/autopay",
  asyncHandler(async (req, res) => {
    await ensureDatabaseSeeded();

    const rawHandle = typeof req.body?.upiHandle === "string" ? req.body.upiHandle.trim() : "";
    const digitsOnly = rawHandle.replace(/[\s-]+/g, "").replace(/^\+?91(?=\d{10}$)/, "");
    const upiHandle = /^\d{8,12}$/.test(digitsOnly) ? digitsOnly : rawHandle;
    const upiApp = typeof req.body?.upiApp === "string" ? req.body.upiApp.trim() : "";
    if (!upiHandle || (!/^[^\s@]+@[^\s@]+$/.test(upiHandle) && !/^\d{8,12}$/.test(upiHandle))) {
      return res.status(400).json({
        error: "Please enter a valid UPI ID (e.g. name@ybl) or 8-12 digit UPI number.",
      });
    }

    const token = decodeURIComponent(req.params.token);
    const student = await StudentModel.findOne({
      $or: [{ slug: token }, { id: token }],
    });

    if (!student) {
      return res.status(404).json({ error: "Student record not found." });
    }

    const ownerId = student.ownerId || "";
    const ownerFilter = buildOwnerFilter(ownerId);
    const today = getTodayISO();
    const settings = await getTeacherSettings(ownerId);
    const activeYear = settings.academicYear || String(new Date().getFullYear());
    const existingMandate = await MandateModel.findOne({ studentId: student.id, ...ownerFilter });
    const mandateCode =
      existingMandate?.mandateId ??
      student.mandateId ??
      `MNDT-${activeYear}-${Math.floor(1000 + Math.random() * 9000)}`;

    let savedMandate;
    if (existingMandate) {
      existingMandate.status = "Active";
      existingMandate.upiHandle = upiHandle;
      existingMandate.lastDebitDate = today;
      await existingMandate.save();
      savedMandate = existingMandate.toJSON();
    } else {
      const created = await MandateModel.create({
        id: `m-${Date.now()}`,
        ownerId,
        mandateId: mandateCode,
        studentId: student.id,
        monthlyAmount: student.monthlyFee,
        billingDate: student.billingDate,
        status: "Active",
        upiHandle,
        createdAt: today,
        lastDebitDate: today,
      });
      savedMandate = created.toJSON();
    }

    student.autoPayStatus = "Active";
    student.mandateId = mandateCode;
    await student.save();

    const appLabel = upiApp ? `${upiApp} ` : "";
    const log = await createAndSendWhatsAppLog({
      id: `wa-${Date.now()}`,
      ownerId,
      studentId: student.id,
      parentName: student.parentName,
      parentPhone: student.parentPhone,
      messageType: "Payment Confirmation",
      content: `${appLabel}UPI AutoPay Mandate ${mandateCode} is now ACTIVE for ${student.name} (${upiHandle}) at ${settings.instituteName}.`,
      timestamp: new Date().toISOString(),
      templateParams: [student.parentName, student.name, mandateCode],
    });
    await incrementWhatsAppUsage(1, ownerId);

    return res.json({
      student: student.toJSON(),
      mandate: savedMandate,
      log,
    });
  })
);

const UPI_APP_METHODS = {
  phonepe: "PhonePe UPI",
  gpay: "Google Pay UPI",
  paytm: "UPI Manual",
  bhim: "UPI Manual",
  upi: "UPI Manual",
};

router.post(
  "/:token/pay",
  asyncHandler(async (req, res) => {
    await ensureDatabaseSeeded();

    const appKey = typeof req.body?.app === "string" ? req.body.app.trim().toLowerCase() : "upi";
    const method = UPI_APP_METHODS[appKey] ?? "UPI Manual";
    const utr = typeof req.body?.utr === "string" ? req.body.utr.trim() : "";
    const payerUpi = typeof req.body?.payerUpi === "string" ? req.body.payerUpi.trim() : "";
    const requestedPaymentId =
      typeof req.body?.paymentId === "string" ? req.body.paymentId.trim() : "";

    if (!/^[A-Za-z0-9/_-]{8,35}$/.test(utr)) {
      return res.status(400).json({
        error: "Enter a valid 12-digit UTR / UPI reference number (8 to 35 characters).",
      });
    }
    if (payerUpi) {
      const cleanPayerDigits = payerUpi.replace(/[\s-]+/g, "").replace(/^\+?91(?=\d{10}$)/, "");
      if (!/^[^\s@]+@[^\s@]+$/.test(payerUpi) && !/^\d{8,12}$/.test(cleanPayerDigits)) {
        return res.status(400).json({
          error: "Enter a valid payer UPI ID (e.g. name@ybl) or 8-12 digit UPI number.",
        });
      }
    }

    const token = decodeURIComponent(req.params.token);
    const student = await StudentModel.findOne({
      $or: [{ slug: token }, { id: token }],
    });

    if (!student) {
      return res.status(404).json({ error: "Student record not found." });
    }

    const ownerId = student.ownerId || "";
    const ownerFilter = buildOwnerFilter(ownerId);
    const today = getTodayISO();
    const formattedRef = utr.toUpperCase().startsWith("UTR/") ? utr : `UTR/${utr}`;

    let targetPayment = null;
    if (requestedPaymentId) {
      targetPayment = await PaymentModel.findOne({
        id: requestedPaymentId,
        studentId: student.id,
        ...ownerFilter,
      });
      if (!targetPayment) {
        return res.status(404).json({ error: "Fee invoice not found for this student." });
      }
      if (targetPayment.status === "Paid") {
        return res.status(400).json({ error: "This fee invoice is already marked Paid." });
      }
    } else {
      targetPayment = await PaymentModel.findOne({
        studentId: student.id,
        status: { $in: ["Pending", "Failed", "Overdue"] },
        ...ownerFilter,
      }).sort({ paymentDate: -1 });
    }

    const settings = await getTeacherSettings(ownerId);
    const activeYear = settings.academicYear || String(new Date().getFullYear());
    const billingMonth =
      settings.currentBillingMonth || getDefaultBillingMonth(activeYear);

    let savedPayment;
    if (targetPayment) {
      targetPayment.status = "Paid";
      targetPayment.paymentDate = today;
      targetPayment.method = method;
      targetPayment.transactionRef = formattedRef;
      await targetPayment.save();
      savedPayment = targetPayment.toJSON();
    } else {
      const prefix = settings.receiptPrefix || `RCPT-${activeYear}`;
      const created = await PaymentModel.create({
        id: `pay-${Date.now()}`,
        ownerId,
        receiptNo: `${prefix}-${String(Date.now()).slice(-6)}`,
        studentId: student.id,
        billingMonth,
        amount: student.monthlyFee,
        paymentDate: today,
        method,
        status: "Paid",
        transactionRef: formattedRef,
      });
      savedPayment = created.toJSON();
    }

    student.paymentStatus = "Paid";
    await student.save();

    let log = null;
    if (settings.autoSendPaymentReceipts) {
      const content = buildPaymentReceiptMessage({
        student,
        payment: savedPayment,
        settings,
        payerUpi,
      });
      log = await createAndSendWhatsAppLog({
        id: `wa-${Date.now()}`,
        ownerId,
        studentId: student.id,
        parentName: student.parentName,
        parentPhone: student.parentPhone,
        messageType: "Payment Confirmation",
        content,
        timestamp: new Date().toISOString(),
        templateParams: [
          student.parentName,
          student.name,
          `₹${Number(savedPayment.amount || 0).toLocaleString("en-IN")}`,
          savedPayment.receiptNo,
        ],
      });
      await incrementWhatsAppUsage(1, ownerId);
    }

    const cleanStudent = student.toJSON();
    broadcastPaymentEvent({
      type: "payment_updated",
      ownerId,
      studentId: student.id,
      payment: savedPayment,
      student: cleanStudent,
      log,
    });

    return res.json({
      payment: savedPayment,
      student: cleanStudent,
      log,
    });
  })
);

export default router;
