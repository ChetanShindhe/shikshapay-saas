import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { SignJWT, jwtVerify } from "jose";
import { AuthUser, UserRole } from "@/types";

export const SESSION_COOKIE_NAME = "shikshapay_session";
export type { AuthUser, UserRole };

function getJwtSecretKey(): Uint8Array {
  const secret = process.env.JWT_SECRET || "shikshapay-local-dev-jwt-secret-change-me";
  if (!process.env.JWT_SECRET && process.env.NODE_ENV === "production") {
    console.warn("[ShikshaPay] JWT_SECRET is not set in production; using fallback secret.");
  }
  return new TextEncoder().encode(secret);
}

export async function signAuthToken(user: AuthUser): Promise<string> {
  return new SignJWT({
    id: user.id,
    username: user.username ?? "",
    name: user.name,
    email: user.email ?? "",
    phone: user.phone ?? "",
    role: user.role,
    instituteName: user.instituteName ?? "",
    city: user.city ?? "",
    collegeCode: user.collegeCode ?? "",
  })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(user.id)
    .setIssuedAt()
    .setExpirationTime("7d")
    .sign(getJwtSecretKey());
}

export async function verifyAuthToken(token: string): Promise<AuthUser | null> {
  try {
    const { payload } = await jwtVerify(token, getJwtSecretKey());
    if (
      typeof payload.id !== "string" ||
      typeof payload.name !== "string" ||
      (payload.role !== "teacher" && payload.role !== "admin" && payload.role !== "principal")
    ) {
      return null;
    }
    return {
      id: payload.id,
      username: typeof payload.username === "string" ? payload.username : "",
      name: payload.name,
      email: typeof payload.email === "string" ? payload.email : "",
      phone: typeof payload.phone === "string" ? payload.phone : "",
      role: payload.role,
      instituteName: typeof payload.instituteName === "string" ? payload.instituteName : undefined,
      city: typeof payload.city === "string" ? payload.city : undefined,
      collegeCode: typeof payload.collegeCode === "string" ? payload.collegeCode : undefined,
    };
  } catch {
    return null;
  }
}

export async function getSessionUser(): Promise<AuthUser | null> {
  const cookieStore = cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (!token) return null;
  return verifyAuthToken(token);
}

export function attachSessionCookie(res: NextResponse, token: string): void {
  res.cookies.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 7,
  });
}

export function clearSessionCookie(res: NextResponse): void {
  res.cookies.set(SESSION_COOKIE_NAME, "", {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 0,
  });
}

export async function requireAuth(allowedRoles?: UserRole[]): Promise<
  | { user: AuthUser; errorResponse?: never }
  | { user?: never; errorResponse: NextResponse }
> {
  const user = await getSessionUser();
  if (!user) {
    return {
      errorResponse: NextResponse.json(
        { error: "Authentication required. Please sign in." },
        { status: 401 }
      ),
    };
  }
  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return {
      errorResponse: NextResponse.json(
        { error: "Forbidden: insufficient permissions for this action." },
        { status: 403 }
      ),
    };
  }
  return { user };
}
