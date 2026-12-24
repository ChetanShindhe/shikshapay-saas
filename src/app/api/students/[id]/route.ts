import { NextRequest, NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth";
import { ensureDatabaseSeeded } from "@/lib/seed";
import { handleApiError } from "@/lib/serverHelpers";
import { AttendanceModel, MandateModel, PaymentModel, StudentModel } from "@/models";
import { Student } from "@/types";

export const dynamic = "force-dynamic";

export async function PATCH(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const auth = await requireAuth(["teacher", "admin"]);
    if (auth.errorResponse) return auth.errorResponse;

    await ensureDatabaseSeeded();

    const patch = (await req.json()) as Partial<Student>;
    delete patch.id;
    delete patch.slug;

    const updated = await StudentModel.findOneAndUpdate(
      { id: params.id },
      { $set: patch },
      { new: true }
    );

    if (!updated) {
      return NextResponse.json({ error: "Student not found." }, { status: 404 });
    }

    return NextResponse.json({ student: updated.toJSON() });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function DELETE(
  _req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const auth = await requireAuth(["teacher", "admin"]);
    if (auth.errorResponse) return auth.errorResponse;

    await ensureDatabaseSeeded();

    const deleted = await StudentModel.findOneAndDelete({ id: params.id });
    if (!deleted) {
      return NextResponse.json({ error: "Student not found." }, { status: 404 });
    }

    await Promise.all([
      AttendanceModel.deleteMany({ studentId: params.id }),
      PaymentModel.deleteMany({ studentId: params.id }),
      MandateModel.deleteMany({ studentId: params.id }),
    ]);

    return NextResponse.json({ ok: true, id: params.id });
  } catch (err) {
    return handleApiError(err);
  }
}
