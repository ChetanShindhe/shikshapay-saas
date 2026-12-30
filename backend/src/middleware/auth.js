import { SignJWT, jwtVerify } from "jose";

export const SESSION_COOKIE_NAME = "shikshapay_session";

function getJwtSecretKey() {
  const secret = process.env.JWT_SECRET || "shikshapay-local-dev-jwt-secret-change-me";
  if (!process.env.JWT_SECRET && process.env.NODE_ENV === "production") {
    console.warn("[ShikshaPay Backend] JWT_SECRET is not set in production; using fallback secret.");
  }
  return new TextEncoder().encode(secret);
}

export async function signAuthToken(user) {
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

export async function verifyAuthToken(token) {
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

export async function getSessionUser(req) {
  const token = req.cookies?.[SESSION_COOKIE_NAME];
  if (!token) return null;
  return verifyAuthToken(token);
}

export function attachSessionCookie(res, token) {
  res.cookie(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 7 * 24 * 60 * 60 * 1000,
  });
}

export function clearSessionCookie(res) {
  res.cookie(SESSION_COOKIE_NAME, "", {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 0,
  });
}

export function requireAuth(allowedRoles) {
  return async (req, res, next) => {
    try {
      const user = await getSessionUser(req);
      if (!user) {
        return res.status(401).json({ error: "Authentication required. Please sign in." });
      }
      if (allowedRoles && !allowedRoles.includes(user.role)) {
        return res
          .status(403)
          .json({ error: "Forbidden: insufficient permissions for this action." });
      }
      req.user = user;
      return next();
    } catch (err) {
      return next(err);
    }
  };
}
