import { NextRequest, NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth";
import { ensureDatabaseSeeded } from "@/lib/seed";
import { handleApiError } from "@/lib/serverHelpers";
import { BatchModel } from "@/models";
import { Batch } from "@/types";

export const dynamic = "force-dynamic";

export async function PATCH(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const auth = await requireAuth(["teacher", "admin"]);
    if (auth.errorResponse) return auth.errorResponse;

    await ensureDatabaseSeeded();

    const patch = (await req.json()) as Partial<Batch>;
    delete patch.id;

    const updated = await BatchModel.findOneAndUpdate(
      { id: params.id },
      { $set: patch },
      { new: true }
    );

    if (!updated) {
      return NextResponse.json({ error: "Batch not found." }, { status: 404 });
    }

    return NextResponse.json({ batch: updated.toJSON() });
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

    const deleted = await BatchModel.findOneAndDelete({ id: params.id });
    if (!deleted) {
      return NextResponse.json({ error: "Batch not found." }, { status: 404 });
    }

    return NextResponse.json({ ok: true, id: params.id });
  } catch (err) {
    return handleApiError(err);
  }
}
