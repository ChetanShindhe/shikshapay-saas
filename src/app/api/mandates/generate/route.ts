import { NextRequest, NextResponse } from "next/server";
import { INITIAL_TEACHER_SETTINGS } from "@/data/mockData";
import { requireAuth } from "@/lib/auth";
import { getTodayISO } from "@/lib/format";
import { ensureDatabaseSeeded } from "@/lib/seed";
import { getConfigData, handleApiError } from "@/lib/serverHelpers";
import { MandateModel, StudentModel, WhatsAppLogModel } from "@/models";
import { MandateRecord, TeacherSettings, WhatsAppLog } from "@/types";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  try {
    const auth = await requireAuth(["teacher", "admin"]);
    if (auth.errorResponse) return auth.errorResponse;

    await ensureDatabaseSeeded();

    const body = (await req.json()) as {
      studentId?: string;
      monthlyAmount?: number;
      billingDate?: number;
    };

    const student = await StudentModel.findOne({ id: body.studentId });
    if (!student) {
      return NextResponse.json({ error: "Student not found." }, { status: 404 });
    }

    const monthlyAmount = Number(body.monthlyAmount ?? student.monthlyFee);
    const billingDate = Number(body.billingDate ?? student.billingDate);
    const code = `MNDT-2026-${Math.floor(1000 + Math.random() * 9000)}`;
    const portalPath = `/parent/${student.slug}`;

    const existing = await MandateModel.findOne({ studentId: student.id });
    let mandate: MandateRecord;

    if (existing) {
      existing.mandateId = code;
      existing.monthlyAmount = monthlyAmount;
      existing.billingDate = billingDate;
      existing.status = "Pending";
      await existing.save();
      mandate = existing.toJSON() as unknown as MandateRecord;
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

    const settings = await getConfigData<TeacherSettings>(
      "teacher_settings",
      INITIAL_TEACHER_SETTINGS
    );

    const log: WhatsAppLog = {
      id: `wa-${Date.now()}`,
      studentId: student.id,
      parentName: student.parentName,
      parentPhone: student.parentPhone,
      messageType: "AutoPay Mandate Link",
      content: `Namaste ${student.parentName} ji, enable effortless monthly UPI AutoPay of ₹${monthlyAmount.toLocaleString(
        "en-IN"
      )} (billed on ${billingDate}th) for ${student.name} via ${settings.instituteName}: ${portalPath}`,
      timestamp: new Date().toISOString(),
      status: "Sent",
    };

    await WhatsAppLogModel.create(log);

    return NextResponse.json({ mandate, portalPath, log }, { status: 201 });
  } catch (err) {
    return handleApiError(err);
  }
}
