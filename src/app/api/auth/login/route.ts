import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { attachSessionCookie, AuthUser, signAuthToken, UserRole } from "@/lib/auth";
import { ensureDatabaseSeeded } from "@/lib/seed";
import { handleApiError } from "@/lib/serverHelpers";
import { UserModel } from "@/models";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  try {
    await ensureDatabaseSeeded();

    const body = (await req.json()) as {
      emailOrPhone?: string;
      password?: string;
      expectedRole?: UserRole;
    };

    const identifier = body.emailOrPhone?.trim();
    const password = body.password ?? "";

    if (!identifier || !password) {
      return NextResponse.json(
        { error: "Email/mobile and password are required." },
        { status: 400 }
      );
    }

    const userDoc = await UserModel.findOne({
      $or: [{ email: identifier.toLowerCase() }, { phone: identifier }],
    }).lean();

    if (!userDoc) {
      return NextResponse.json({ error: "Invalid email/mobile or password." }, { status: 401 });
    }

    if (userDoc.status === "Suspended") {
      return NextResponse.json(
        { error: "This account has been suspended. Please contact support." },
        { status: 403 }
      );
    }

    const valid = await bcrypt.compare(password, userDoc.passwordHash);
    if (!valid) {
      return NextResponse.json({ error: "Invalid email/mobile or password." }, { status: 401 });
    }

    if (body.expectedRole === "admin" && userDoc.role !== "admin") {
      return NextResponse.json(
        { error: "This account does not have Super Admin privileges." },
        { status: 403 }
      );
    }

    const user: AuthUser = {
      id: userDoc.id,
      name: userDoc.name,
      email: userDoc.email,
      phone: userDoc.phone,
      role: userDoc.role,
      instituteName: userDoc.instituteName,
    };

    const token = await signAuthToken(user);
    const res = NextResponse.json({ user });
    attachSessionCookie(res, token);
    return res;
  } catch (err) {
    return handleApiError(err);
  }
}
