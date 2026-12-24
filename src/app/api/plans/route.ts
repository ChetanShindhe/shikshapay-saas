import { NextResponse } from "next/server";
import { ensureDatabaseSeeded } from "@/lib/seed";
import { handleApiError } from "@/lib/serverHelpers";
import { PlanModel, stripMongoIds } from "@/models";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    await ensureDatabaseSeeded();
    const plans = await PlanModel.find({}).sort({ price: 1 }).lean();
    return NextResponse.json({
      plans: stripMongoIds(plans as unknown as Record<string, unknown>[]),
    });
  } catch (err) {
    return handleApiError(err);
  }
}
