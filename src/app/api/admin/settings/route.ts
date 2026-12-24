import { NextRequest, NextResponse } from "next/server";
import { INITIAL_ADMIN_SETTINGS } from "@/data/mockData";
import { requireAuth } from "@/lib/auth";
import { ensureDatabaseSeeded } from "@/lib/seed";
import { getConfigData, handleApiError, setConfigData } from "@/lib/serverHelpers";
import { AdminPlatformSettings } from "@/types";

export const dynamic = "force-dynamic";

export async function PATCH(req: NextRequest) {
  try {
    const auth = await requireAuth(["admin"]);
    if (auth.errorResponse) return auth.errorResponse;

    await ensureDatabaseSeeded();

    const patch = (await req.json()) as Partial<AdminPlatformSettings>;
    const current = await getConfigData<AdminPlatformSettings>(
      "admin_settings",
      INITIAL_ADMIN_SETTINGS
    );
    const next = { ...current, ...patch };
    await setConfigData("admin_settings", next as unknown as Record<string, unknown>);

    return NextResponse.json({ adminSettings: next });
  } catch (err) {
    return handleApiError(err);
  }
}
