import { NextRequest, NextResponse } from "next/server";
import { INITIAL_TEACHER_SUBSCRIPTION } from "@/data/mockData";
import { requireAuth } from "@/lib/auth";
import { getTodayISO } from "@/lib/format";
import { ensureDatabaseSeeded } from "@/lib/seed";
import { getConfigData, handleApiError, setConfigData } from "@/lib/serverHelpers";
import { PlanModel } from "@/models";
import { PlanId, TeacherSubscription } from "@/types";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  try {
    const auth = await requireAuth(["teacher", "admin"]);
    if (auth.errorResponse) return auth.errorResponse;

    await ensureDatabaseSeeded();

    const body = (await req.json()) as {
      planId?: PlanId;
      status?: TeacherSubscription["status"];
    };

    const current = await getConfigData<TeacherSubscription>(
      "teacher_subscription",
      INITIAL_TEACHER_SUBSCRIPTION
    );

    let next: TeacherSubscription = current;

    if (body.planId) {
      const plan = await PlanModel.findOne({ id: body.planId }).lean();
      if (!plan) {
        return NextResponse.json({ error: "Plan not found." }, { status: 404 });
      }
      const nextRenewal = new Date();
      nextRenewal.setMonth(nextRenewal.getMonth() + 1);

      next = {
        ...current,
        planId: body.planId,
        status: body.planId === "starter" ? "Trialing" : "Active",
        renewalDate: nextRenewal.toISOString().slice(0, 10),
        billingHistory: [
          {
            id: `inv-${Date.now()}`,
            date: getTodayISO(),
            planName: plan.name,
            amount: plan.price,
            status: "Paid",
          },
          ...current.billingHistory,
        ],
      };
    } else if (body.status) {
      next = {
        ...current,
        status: body.status,
      };
    } else {
      return NextResponse.json(
        { error: "Provide planId or status to update subscription." },
        { status: 400 }
      );
    }

    await setConfigData("teacher_subscription", next as unknown as Record<string, unknown>);
    return NextResponse.json({ subscription: next });
  } catch (err) {
    return handleApiError(err);
  }
}
