import { NextRequest, NextResponse } from "next/server";
import { INITIAL_TEACHER_SETTINGS } from "@/data/mockData";
import { ensureDatabaseSeeded } from "@/lib/seed";
import { getConfigData, handleApiError } from "@/lib/serverHelpers";
import {
  AttendanceModel,
  BatchModel,
  MandateModel,
  PaymentModel,
  StudentModel,
  stripMongoIds,
} from "@/models";
import { TeacherSettings } from "@/types";

export const dynamic = "force-dynamic";

export async function GET(
  _req: NextRequest,
  { params }: { params: { token: string } }
) {
  try {
    await ensureDatabaseSeeded();

    const token = decodeURIComponent(params.token);
    const studentDoc = await StudentModel.findOne({
      $or: [{ slug: token }, { id: token }],
    }).lean();

    if (!studentDoc) {
      return NextResponse.json({ error: "Parent portal link not found." }, { status: 404 });
    }

    const [batchDoc, mandateDoc, attendanceDocs, paymentDocs, allStudents, settings] =
      await Promise.all([
        BatchModel.findOne({ id: studentDoc.batchId }).lean(),
        MandateModel.findOne({ studentId: studentDoc.id }).lean(),
        AttendanceModel.find({ studentId: studentDoc.id }).sort({ date: -1 }).lean(),
        PaymentModel.find({ studentId: studentDoc.id }).sort({ paymentDate: -1 }).lean(),
        StudentModel.find({}, { id: 1, slug: 1, name: 1, autoPayStatus: 1, _id: 0 }).lean(),
        getConfigData<TeacherSettings>("teacher_settings", INITIAL_TEACHER_SETTINGS),
      ]);

    const [cleanStudent] = stripMongoIds([studentDoc as unknown as Record<string, unknown>]);
    const cleanBatch = batchDoc
      ? stripMongoIds([batchDoc as unknown as Record<string, unknown>])[0]
      : null;
    const cleanMandate = mandateDoc
      ? stripMongoIds([mandateDoc as unknown as Record<string, unknown>])[0]
      : null;

    return NextResponse.json({
      student: cleanStudent,
      batch: cleanBatch,
      mandate: cleanMandate,
      attendance: stripMongoIds(attendanceDocs as unknown as Record<string, unknown>[]),
      payments: stripMongoIds(paymentDocs as unknown as Record<string, unknown>[]),
      switcherStudents: allStudents,
      settings: {
        instituteName: settings.instituteName,
        instituteCity: settings.instituteCity,
        instituteAddress: settings.instituteAddress,
        phone: settings.phone,
        upiId: settings.upiId,
        upiNumber: settings.upiNumber ?? "",
        phonepeQrUrl: settings.phonepeQrUrl ?? "",
      },
    });
  } catch (err) {
    return handleApiError(err);
  }
}
