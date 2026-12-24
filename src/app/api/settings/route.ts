import { NextRequest, NextResponse } from "next/server";
import { INITIAL_TEACHER_SETTINGS } from "@/data/mockData";
import { requireAuth } from "@/lib/auth";
import { ensureDatabaseSeeded } from "@/lib/seed";
import { getConfigData, handleApiError, setConfigData } from "@/lib/serverHelpers";
import { TeacherSettings } from "@/types";

export const dynamic = "force-dynamic";

export async function PATCH(req: NextRequest) {
  try {
    const auth = await requireAuth(["teacher", "admin"]);
    if (auth.errorResponse) return auth.errorResponse;

    await ensureDatabaseSeeded();

    const patch = (await req.json()) as Partial<TeacherSettings>;
    const current = await getConfigData<TeacherSettings>(
      "teacher_settings",
      INITIAL_TEACHER_SETTINGS
    );
    const next = { ...current, ...patch };
    await setConfigData("teacher_settings", next as unknown as Record<string, unknown>);

    return NextResponse.json({ settings: next });
  } catch (err) {
    return handleApiError(err);
  }
}
