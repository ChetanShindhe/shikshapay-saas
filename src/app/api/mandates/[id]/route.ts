import { NextRequest, NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth";
import { ensureDatabaseSeeded } from "@/lib/seed";
import { handleApiError } from "@/lib/serverHelpers";
import { MandateModel, StudentModel } from "@/models";
import { MandateRecord } from "@/types";

export const dynamic = "force-dynamic";

export async function PATCH(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const auth = await requireAuth(["teacher", "admin"]);
    if (auth.errorResponse) return auth.errorResponse;

    await ensureDatabaseSeeded();

    const body = (await req.json()) as {
      status?: MandateRecord["status"];
      upiHandle?: string;
    };

    if (!body.status) {
      return NextResponse.json({ error: "Mandate status is required." }, { status: 400 });
    }

    const updated = await MandateModel.findOneAndUpdate(
      { id: params.id },
      {
        $set: {
          status: body.status,
          ...(body.upiHandle !== undefined ? { upiHandle: body.upiHandle } : {}),
        },
      },
      { new: true }
    );

    if (!updated) {
      return NextResponse.json({ error: "Mandate not found." }, { status: 404 });
    }

    await StudentModel.updateOne(
      { id: updated.studentId },
      { $set: { autoPayStatus: body.status } }
    );

    return NextResponse.json({ mandate: updated.toJSON() });
  } catch (err) {
    return handleApiError(err);
  }
}
