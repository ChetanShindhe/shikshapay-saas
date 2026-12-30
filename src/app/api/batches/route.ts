import { NextRequest, NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth";
import { getTodayISO } from "@/lib/format";
import { ensureDatabaseSeeded } from "@/lib/seed";
import { handleApiError } from "@/lib/serverHelpers";
import { BatchModel, stripMongoIds } from "@/models";
import { Batch } from "@/types";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const auth = await requireAuth(["teacher", "admin"]);
    if (auth.errorResponse) return auth.errorResponse;

    await ensureDatabaseSeeded();
    const docs = await BatchModel.find({}).sort({ createdAt: 1 }).lean();
    return NextResponse.json({
      batches: stripMongoIds(docs as unknown as Record<string, unknown>[]),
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

    const body = (await req.json()) as Partial<Batch>;
    const name = body.name?.trim();
    const subject = body.subject?.trim();
    const grade = body.grade?.trim();
    const timing = body.timing?.trim();
    const teacherName = body.teacherName?.trim();

    if (!name || !subject || !grade || !timing || !teacherName) {
      return NextResponse.json(
        { error: "Batch name, subject, grade, timing, and teacher name are required." },
        { status: 400 }
      );
    }

    const batchPayload: Batch = {
      id: `batch-${Date.now()}`,
      name,
      subject,
      grade,
      timing,
      teacherName,
      defaultFee: Number(body.defaultFee ?? 2500),
      semester: body.semester?.trim() || "",
      days:
        Array.isArray(body.days) && body.days.length > 0
          ? body.days
          : ["Mon", "Wed", "Fri", "Sat"],
      createdAt: getTodayISO(),
    };

    await BatchModel.create(batchPayload);
    return NextResponse.json({ batch: batchPayload }, { status: 201 });
  } catch (err) {
    return handleApiError(err);
  }
}
