import { NextRequest, NextResponse } from "next/server";
import { INITIAL_TEACHER_SETTINGS } from "@/data/mockData";
import { requireAuth } from "@/lib/auth";
import { getTodayISO } from "@/lib/format";
import { ensureDatabaseSeeded } from "@/lib/seed";
import { getConfigData, handleApiError, incrementWhatsAppUsage } from "@/lib/serverHelpers";
import { PaymentModel, StudentModel, WhatsAppLogModel, stripMongoIds } from "@/models";
import { PaymentRecord, TeacherSettings, WhatsAppLog } from "@/types";

export const dynamic = "force-dynamic";

export async function POST(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const auth = await requireAuth(["teacher", "admin"]);
    if (auth.errorResponse) return auth.errorResponse;

    await ensureDatabaseSeeded();

    const body = (await req.json().catch(() => ({}))) as {
      method?: PaymentRecord["method"];
      transactionRef?: string;
    };
    const method: PaymentRecord["method"] = body.method ?? "UPI Manual";
    const today = getTodayISO();
    const rawRef = typeof body.transactionRef === "string" ? body.transactionRef.trim() : "";
    const transactionRef =
      rawRef || `UPI/${Math.floor(434000000000 + Math.random() * 99999999)}`;

    const payment = await PaymentModel.findOneAndUpdate(
      { id: params.id },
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
      return NextResponse.json({ error: "Payment record not found." }, { status: 404 });
    }

    const student = await StudentModel.findOneAndUpdate(
      { id: payment.studentId },
      { $set: { paymentStatus: "Paid" } },
      { new: true }
    ).lean();

    const settings = await getConfigData<TeacherSettings>(
      "teacher_settings",
      INITIAL_TEACHER_SETTINGS
    );

    let log: WhatsAppLog | null = null;
    if (student && settings.autoSendPaymentReceipts) {
      log = {
        id: `wa-${Date.now()}`,
        studentId: student.id,
        parentName: student.parentName,
        parentPhone: student.parentPhone,
        messageType: "Payment Confirmation",
        content: `Thank you ${student.parentName} ji! Tuition fee of ₹${payment.amount.toLocaleString(
          "en-IN"
        )} for ${student.name} (${payment.billingMonth}) has been received via ${method}. Receipt #${
          payment.receiptNo
        } is ready.`,
        timestamp: new Date().toISOString(),
        status: "Delivered",
      };
      await WhatsAppLogModel.create(log);
      await incrementWhatsAppUsage(1);
    }

    const [cleanPayment] = stripMongoIds([payment as unknown as Record<string, unknown>]);

    return NextResponse.json({
      payment: cleanPayment,
      log,
    });
  } catch (err) {
    return handleApiError(err);
  }
}
