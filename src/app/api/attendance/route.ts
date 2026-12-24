import { NextRequest, NextResponse } from "next/server";
import { INITIAL_TEACHER_SETTINGS } from "@/data/mockData";
import { requireAuth } from "@/lib/auth";
import { formatIndianDate } from "@/lib/format";
import { ensureDatabaseSeeded } from "@/lib/seed";
import { getConfigData, handleApiError, incrementWhatsAppUsage } from "@/lib/serverHelpers";
import {
  AttendanceModel,
  BatchModel,
  StudentModel,
  WhatsAppLogModel,
  stripMongoIds,
} from "@/models";
import { AttendanceRecord, AttendanceStatus, TeacherSettings, WhatsAppLog } from "@/types";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const auth = await requireAuth(["teacher", "admin"]);
    if (auth.errorResponse) return auth.errorResponse;

    await ensureDatabaseSeeded();
    const docs = await AttendanceModel.find({}).sort({ date: -1 }).lean();
    return NextResponse.json({
      attendance: stripMongoIds(docs as unknown as Record<string, unknown>[]),
    });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(req: NextRequest) {
  try {
    const auth = await requireAuth(["teacher", "admin"]);
    if (auth.errorResponse) return auth.errorResponse;

    await ensureDatabaseSeeded();

    const body = (await req.json()) as {
      batchId?: string;
      date?: string;
      statuses?: Record<string, AttendanceStatus>;
      alreadyNotifiedStudentIds?: string[];
    };

    const batchId = body.batchId?.trim();
    const date = body.date?.trim();
    const statuses = body.statuses ?? {};

    if (!batchId || !date) {
      return NextResponse.json(
        { error: "Batch ID and date are required." },
        { status: 400 }
      );
    }

    const [batch, batchStudents, settings] = await Promise.all([
      BatchModel.findOne({ id: batchId }).lean(),
      StudentModel.find({ batchId }).lean(),
      getConfigData<TeacherSettings>("teacher_settings", INITIAL_TEACHER_SETTINGS),
    ]);

    const nowIso = new Date().toISOString();
    const alreadyNotified = new Set(body.alreadyNotifiedStudentIds ?? []);

    const records: AttendanceRecord[] = batchStudents.map((stu) => {
      const st = statuses[stu.id] || "Present";
      return {
        id: `att-${date}-${stu.id}`,
        date,
        batchId,
        studentId: stu.id,
        status: st,
        markedAt: nowIso,
        notifiedParent: st === "Absent" && settings.autoSendAbsentAlerts,
      };
    });

    if (records.length > 0) {
      await AttendanceModel.bulkWrite(
        records.map((rec) => ({
          updateOne: {
            filter: { date: rec.date, batchId: rec.batchId, studentId: rec.studentId },
            update: {
              $setOnInsert: {
                id: rec.id,
                date: rec.date,
                batchId: rec.batchId,
                studentId: rec.studentId,
              },
              $set: {
                status: rec.status,
                markedAt: rec.markedAt,
                notifiedParent: rec.notifiedParent,
              },
            },
            upsert: true,
          },
        }))
      );
    }

    const absentStudents = batchStudents.filter(
      (s) => (statuses[s.id] || "Present") === "Absent"
    );
    const studentsToNotify = absentStudents.filter((s) => !alreadyNotified.has(s.id));

    const sentLogs: WhatsAppLog[] = settings.autoSendAbsentAlerts
      ? studentsToNotify.map((stu, idx) => ({
          id: `wa-${Date.now()}-${idx}`,
          studentId: stu.id,
          parentName: stu.parentName,
          parentPhone: stu.parentPhone,
          messageType: "Student Absent Alert",
          content: `Namaste ${stu.parentName} ji, ${stu.name} was marked ABSENT for ${
            batch?.name ?? "class"
          } on ${formatIndianDate(date)} (${batch?.timing ?? ""}) at ${settings.instituteName}.`,
          timestamp: nowIso,
          status: "Delivered",
        }))
      : [];

    if (sentLogs.length > 0) {
      await WhatsAppLogModel.insertMany(sentLogs);
    }
    const whatsappUsedThisMonth = await incrementWhatsAppUsage(sentLogs.length);

    const savedRecords = await AttendanceModel.find({ batchId, date }).lean();

    return NextResponse.json({
      records: stripMongoIds(savedRecords as unknown as Record<string, unknown>[]),
      presentCount: batchStudents.length - absentStudents.length,
      absentCount: absentStudents.length,
      sentLogs,
      whatsappUsedThisMonth,
    });
  } catch (err) {
    return handleApiError(err);
  }
}
