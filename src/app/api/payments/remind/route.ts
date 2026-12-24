import { NextRequest, NextResponse } from "next/server";
import { INITIAL_TEACHER_SETTINGS } from "@/data/mockData";
import { requireAuth } from "@/lib/auth";
import { ensureDatabaseSeeded } from "@/lib/seed";
import { getConfigData, handleApiError, incrementWhatsAppUsage } from "@/lib/serverHelpers";
import { StudentModel, WhatsAppLogModel } from "@/models";
import { TeacherSettings, WhatsAppLog } from "@/types";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  try {
    const auth = await requireAuth(["teacher", "admin"]);
    if (auth.errorResponse) return auth.errorResponse;

    await ensureDatabaseSeeded();

    const body = (await req.json()) as { studentId?: string; amount?: number };
    const student = await StudentModel.findOne({ id: body.studentId }).lean();
    if (!student) {
      return NextResponse.json({ error: "Student not found." }, { status: 404 });
    }

    const amount = Number(body.amount ?? student.monthlyFee);
    const settings = await getConfigData<TeacherSettings>(
      "teacher_settings",
      INITIAL_TEACHER_SETTINGS
    );

    const log: WhatsAppLog = {
      id: `wa-${Date.now()}`,
      studentId: student.id,
      parentName: student.parentName,
      parentPhone: student.parentPhone,
      messageType: "Fee Reminder",
      content: `Namaste ${student.parentName} ji, gentle reminder: monthly tuition fee of ₹${amount.toLocaleString(
        "en-IN"
      )} for ${student.name} is due at ${settings.instituteName}. Pay easily via your Parent Portal link.`,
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
