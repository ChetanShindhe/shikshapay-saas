import { NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth";
import { getFullWorkspaceState, handleApiError } from "@/lib/serverHelpers";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const auth = await requireAuth(["teacher", "admin"]);
    if (auth.errorResponse) return auth.errorResponse;

    const state = await getFullWorkspaceState(auth.user.role === "admin");
    return NextResponse.json(state);
  } catch (err) {
    return handleApiError(err);
  }
}
