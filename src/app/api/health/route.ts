import { NextResponse } from "next/server";
import { connectToDatabase } from "@/lib/db";
import { handleApiError } from "@/lib/serverHelpers";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    await connectToDatabase();
    return NextResponse.json({ ok: true, database: "connected" });
  } catch (err) {
    return handleApiError(err);
  }
}
