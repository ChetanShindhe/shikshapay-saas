import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { attachSessionCookie, AuthUser, requireAuth, signAuthToken } from "@/lib/auth";
import { ensureDatabaseSeeded } from "@/lib/seed";
import { handleApiError } from "@/lib/serverHelpers";
import { UserModel } from "@/models";

export const dynamic = "force-dynamic";

export async function PATCH(req: NextRequest) {
  try {
    const auth = await requireAuth(["admin"]);
    if (auth.errorResponse) return auth.errorResponse;

    await ensureDatabaseSeeded();

    const body = (await req.json()) as {
      currentPassword?: string;
      newUsername?: string;
      newPassword?: string;
    };

    const currentPassword = body.currentPassword ?? "";
    const cleanedUsername =
      typeof body.newUsername === "string" ? body.newUsername.trim().toLowerCase() : "";
    const newPassword = typeof body.newPassword === "string" ? body.newPassword : "";

    if (!currentPassword) {
      return NextResponse.json({ error: "Current password is required." }, { status: 400 });
    }
    if (!cleanedUsername && !newPassword) {
      return NextResponse.json(
        { error: "Enter a new username or a new password." },
        { status: 400 }
      );
    }

    const adminUser = await UserModel.findOne({ id: auth.user.id });
    if (!adminUser) {
      return NextResponse.json({ error: "App Creator account not found." }, { status: 404 });
    }

    const valid = await bcrypt.compare(currentPassword, adminUser.passwordHash);
    if (!valid) {
      return NextResponse.json({ error: "Current password is incorrect." }, { status: 401 });
    }

    if (cleanedUsername) {
      if (cleanedUsername.length < 3) {
        return NextResponse.json(
          { error: "Username must be at least 3 characters." },
          { status: 400 }
        );
      }
      const conflict = await UserModel.findOne({
        username: cleanedUsername,
        id: { $ne: adminUser.id },
      }).lean();
      if (conflict) {
        return NextResponse.json(
          { error: "This username is already taken by another account." },
          { status: 409 }
        );
      }
      adminUser.username = cleanedUsername;
    }

    if (newPassword) {
      if (newPassword.length < 6) {
        return NextResponse.json(
          { error: "New password must be at least 6 characters." },
          { status: 400 }
        );
      }
      adminUser.passwordHash = await bcrypt.hash(newPassword, 10);
    }

    adminUser.credentialsCustomized = true;
    await adminUser.save();

    const user: AuthUser = {
      id: adminUser.id,
      username: adminUser.username || adminUser.email || "",
      name: adminUser.name,
      email: adminUser.email || "",
      phone: adminUser.phone || "",
      role: adminUser.role,
      instituteName: adminUser.instituteName,
    };

    const token = await signAuthToken(user);
    const res = NextResponse.json({ user });
    attachSessionCookie(res, token);
    return res;
  } catch (err) {
    return handleApiError(err);
  }
}
