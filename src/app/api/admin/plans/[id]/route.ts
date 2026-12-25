import { NextRequest, NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth";
import { ensureDatabaseSeeded } from "@/lib/seed";
import { handleApiError } from "@/lib/serverHelpers";
import { PlanModel } from "@/models";
import { SubscriptionPlan } from "@/types";

export const dynamic = "force-dynamic";

export async function PATCH(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const auth = await requireAuth(["admin"]);
    if (auth.errorResponse) return auth.errorResponse;

    await ensureDatabaseSeeded();

    const patch = (await req.json()) as Partial<SubscriptionPlan>;
    delete patch.id;

    const updated = await PlanModel.findOneAndUpdate(
      { _id: params.id },
      { $set: patch },
      { new: true }
    );

    if (!updated) {
      return NextResponse.json({ error: "Plan not found." }, { status: 404 });
    }

    return NextResponse.json({ plan: updated.toJSON() });
  } catch (err) {
    return handleApiError(err);
  }
}
