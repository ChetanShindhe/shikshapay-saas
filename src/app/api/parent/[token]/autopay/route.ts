import { NextRequest, NextResponse } from "next/server";
import { INITIAL_TEACHER_SETTINGS } from "@/data/mockData";
import { getTodayISO } from "@/lib/format";
import { ensureDatabaseSeeded } from "@/lib/seed";
import { getConfigData, handleApiError } from "@/lib/serverHelpers";
import { MandateModel, StudentModel, WhatsAppLogModel, stripMongoIds } from "@/models";
import { TeacherSettings } from "@/types";

export const dynamic = "force-dynamic";

export async function POST(
  req: NextRequest,
  { params }: { params: { token: string } }
) {
  try {
    await ensureDatabaseSeeded();

    const body = (await req.json()) as { upiHandle?: string };
    const upiHandle = body.upiHandle?.trim();
    if (!upiHandle || !upiHandle.includes("@")) {
      return NextResponse.json({ error: "Please enter a valid UPI ID (e.g. name@okicici)." }, { status: 400 });
    }

    const token = decodeURIComponent(params.token);
    const student = await StudentModel.findOne({
      $or: [{ slug: token }, { id: token }],
    });

    if (!student) {
      return NextResponse.json({ error: "Student record not found." }, { status: 404 });
    }

    const today = getTodayISO();
    const existingMandate = await MandateModel.findOne({ studentId: student.id });
    const mandateCode =
      existingMandate?.mandateId ??
      student.mandateId ??
      `MNDT-2026-${Math.floor(1000 + Math.random() * 9000)}`;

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

    const settings = await getConfigData<TeacherSettings>(
      "teacher_settings",
      INITIAL_TEACHER_SETTINGS
    );

    const logDoc = await WhatsAppLogModel.create({
      id: `wa-${Date.now()}`,
      studentId: student.id,
      parentName: student.parentName,
      parentPhone: student.parentPhone,
      messageType: "Payment Confirmation",
      content: `UPI AutoPay Mandate ${mandateCode} is now ACTIVE for ${student.name} (${upiHandle}) at ${settings.instituteName}.`,
      timestamp: new Date().toISOString(),
      status: "Delivered",
    });

    const [cleanStudent] = stripMongoIds([student.toJSON() as unknown as Record<string, unknown>]);

    return NextResponse.json({
      student: cleanStudent,
      mandate: savedMandate,
      log: logDoc.toJSON(),
    });
  } catch (err) {
    return handleApiError(err);
  }
}
