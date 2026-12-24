import { NextRequest, NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth";
import { ensureDatabaseSeeded } from "@/lib/seed";
import { handleApiError } from "@/lib/serverHelpers";
import { AdminTeacherModel, UserModel } from "@/models";

export const dynamic = "force-dynamic";

export async function PATCH(
  _req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const auth = await requireAuth(["admin"]);
    if (auth.errorResponse) return auth.errorResponse;

    await ensureDatabaseSeeded();

    const teacher = await AdminTeacherModel.findOne({ id: params.id });
    if (!teacher) {
      return NextResponse.json({ error: "Teacher not found." }, { status: 404 });
    }

    teacher.status = teacher.status === "Suspended" ? "Active" : "Suspended";
    await teacher.save();

    await UserModel.updateOne(
      { email: teacher.email.toLowerCase() },
      { $set: { status: teacher.status } }
    );

    return NextResponse.json({ teacher: teacher.toJSON() });
  } catch (err) {
    return handleApiError(err);
  }
}
