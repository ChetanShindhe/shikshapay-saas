import { NextRequest, NextResponse } from "next/server";
import { INITIAL_TEACHER_SETTINGS } from "@/data/mockData";
import { requireAuth } from "@/lib/auth";
import { ensureDatabaseSeeded } from "@/lib/seed";
import { getConfigData, handleApiError, incrementWhatsAppUsage } from "@/lib/serverHelpers";
import { BatchModel, StudentModel, WhatsAppLogModel } from "@/models";
import { TeacherSettings, WhatsAppLog, WhatsAppMessageType } from "@/types";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  try {
    const auth = await requireAuth(["teacher", "admin"]);
    if (auth.errorResponse) return auth.errorResponse;

    await ensureDatabaseSeeded();

    const body = (await req.json()) as {
      studentId?: string;
      messageType?: WhatsAppMessageType;
      customContent?: string;
    };

    if (!body.studentId || !body.messageType) {
      return NextResponse.json(
        { error: "studentId and messageType are required." },
        { status: 400 }
      );
    }

    const student = await StudentModel.findOne({ id: body.studentId }).lean();
    if (!student) {
      return NextResponse.json({ error: "Student not found." }, { status: 404 });
    }

    const [batch, settings] = await Promise.all([
      BatchModel.findOne({ id: student.batchId }).lean(),
      getConfigData<TeacherSettings>("teacher_settings", INITIAL_TEACHER_SETTINGS),
    ]);

    const defaultBodies: Record<WhatsAppMessageType, string> = {
      "Student Absent Alert": `Namaste ${student.parentName} ji, ${student.name} was marked ABSENT for ${
        batch?.name ?? "class"
      } today (${batch?.timing ?? ""}) at ${settings.instituteName}.`,
      "Fee Reminder": `Namaste ${student.parentName} ji, friendly reminder that monthly fee of ₹${student.monthlyFee.toLocaleString(
        "en-IN"
      )} for ${student.name} is scheduled for ${student.billingDate}th.`,
      "Payment Confirmation": `Thank you ${student.parentName} ji! Fee payment of ₹${student.monthlyFee.toLocaleString(
        "en-IN"
      )} for ${student.name} has been confirmed at ${settings.instituteName}.`,
      "AutoPay Mandate Link": `Namaste ${student.parentName} ji, please approve your UPI AutoPay mandate for ${student.name} using your Parent Portal link.`,
      "Internal Marks Report": `Namaste ${student.parentName} ji, internal exam marks for ${student.name} (${batch?.name ?? "class"}) have been published by ${settings.instituteName}.`,
    };

    const log: WhatsAppLog = {
      id: `wa-${Date.now()}`,
      studentId: student.id,
      parentName: student.parentName,
      parentPhone: student.parentPhone,
      messageType: body.messageType,
      content: body.customContent || defaultBodies[body.messageType],
      timestamp: new Date().toISOString(),
      status: "Delivered",
    };

    await WhatsAppLogModel.create(log);
    const whatsappUsedThisMonth = await incrementWhatsAppUsage(1);

    return NextResponse.json({ log, whatsappUsedThisMonth }, { status: 201 });
  } catch (err) {
    return handleApiError(err);
  }
}
