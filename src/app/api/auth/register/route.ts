import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { AuthUser, clearSessionCookie } from "@/lib/auth";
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
      username?: string;
      email?: string;
      phone?: string;
      password?: string;
      instituteName?: string;
      city?: string;
      role?: string;
      collegeCode?: string;
    };

    const requestedRole = body.role === "principal" ? "principal" : "teacher";
    const name = body.name?.trim();
    const username = body.username?.trim().toLowerCase() ?? "";
    const email = body.email?.trim().toLowerCase() || "";
    const phone = body.phone?.trim() || "";
    const password = body.password ?? "";
    const instituteName = body.instituteName?.trim() || `${name ?? "College"} Institute`;
    const city = body.city?.trim() || "";
    const rawCollegeCode =
      typeof body.collegeCode === "string" ? body.collegeCode.trim().toUpperCase() : "";

    if (!name || username.length < 3 || password.length < 6) {
      return NextResponse.json(
        {
          error:
            "Name, username (at least 3 characters), and password (at least 6 characters) are required.",
        },
        { status: 400 }
      );
    }

    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return NextResponse.json(
        { error: "Please enter a valid email address." },
        { status: 400 }
      );
    }

    const existingUsername = await UserModel.findOne({ username }).lean();
    if (existingUsername) {
      return NextResponse.json(
        { error: "This username is already taken. Please choose another." },
        { status: 409 }
      );
    }

    if (email) {
      const existingEmail = await UserModel.findOne({ email }).lean();
      if (existingEmail) {
        return NextResponse.json(
          { error: "An account with this email already exists." },
          { status: 409 }
        );
      }
    }

    const id = `user-${Date.now()}`;
    const passwordHash = await bcrypt.hash(password, 10);
    const collegeCode =
      requestedRole === "principal"
        ? rawCollegeCode || `COL-${Math.floor(1000 + Math.random() * 9000)}`
        : rawCollegeCode;

    await UserModel.create({
      id,
      username,
      name,
      ...(email ? { email } : {}),
      phone,
      passwordHash,
      role: requestedRole,
      instituteName,
      collegeCode,
      status: requestedRole === "principal" ? "Active" : "Trial",
    });

    if (requestedRole === "teacher") {
      await AdminTeacherModel.create({
        id: `t-${Date.now()}`,
        ownerId: id,
        username,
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
    }

    const user: AuthUser = {
      id,
      username,
      name,
      email,
      phone,
      role: requestedRole,
      instituteName,
      city,
      collegeCode,
    };

    const res = NextResponse.json({ user }, { status: 201 });
    clearSessionCookie(res);
    return res;
  } catch (err) {
    return handleApiError(err);
  }
}
