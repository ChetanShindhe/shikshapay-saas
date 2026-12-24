import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { attachSessionCookie, AuthUser, signAuthToken } from "@/lib/auth";
import { getTodayISO } from "@/lib/format";
import { ensureDatabaseSeeded } from "@/lib/seed";
import { handleApiError } from "@/lib/serverHelpers";
import { AdminTeacherModel, UserModel } from "@/models";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  try {
    await ensureDatabaseSeeded();

    const body = (await req.json()) as {
      name?: string;
      email?: string;
      phone?: string;
      password?: string;
      instituteName?: string;
      city?: string;
    };

    const name = body.name?.trim();
    const email = body.email?.trim().toLowerCase();
    const phone = body.phone?.trim();
    const password = body.password ?? "";
    const instituteName = body.instituteName?.trim() || `${name ?? "Tutor"} Classes`;
    const city = body.city?.trim() || "India";

    if (!name || !email || !phone || password.length < 6) {
      return NextResponse.json(
        { error: "Name, valid email, phone, and a password of at least 6 characters are required." },
        { status: 400 }
      );
    }

    const existing = await UserModel.findOne({ $or: [{ email }, { phone }] }).lean();
    if (existing) {
      return NextResponse.json(
        { error: "An account with this email or mobile number already exists." },
        { status: 409 }
      );
    }

    const id = `user-${Date.now()}`;
    const passwordHash = await bcrypt.hash(password, 10);

    await UserModel.create({
      id,
      name,
      email,
      phone,
      passwordHash,
      role: "teacher",
      instituteName,
      status: "Trial",
    });

    await AdminTeacherModel.create({
      id: `t-${Date.now()}`,
      name,
      instituteName,
      city,
      phone,
      email,
      planId: "starter",
      studentsCount: 0,
      monthlyCollection: 0,
      status: "Trial",
      joinedDate: getTodayISO(),
    });

    const user: AuthUser = {
      id,
      name,
      email,
      phone,
      role: "teacher",
      instituteName,
    };

    const token = await signAuthToken(user);
    const res = NextResponse.json({ user }, { status: 201 });
    attachSessionCookie(res, token);
    return res;
  } catch (err) {
    return handleApiError(err);
  }
}
