import { Router } from "express";
import bcrypt from "bcryptjs";
import {
  attachSessionCookie,
  clearSessionCookie,
  getSessionUser,
  signAuthToken,
} from "../middleware/auth.js";
import { asyncHandler } from "../middleware/errorHandler.js";
import { AdminTeacherModel, UserModel } from "../models/index.js";
import { getTodayISO } from "../utils/format.js";
import { ensureDatabaseSeeded } from "../utils/seed.js";

const router = Router();

router.post(
  "/login",
  asyncHandler(async (req, res) => {
    await ensureDatabaseSeeded();

    const identifier = (req.body?.username ?? req.body?.emailOrPhone ?? "").trim();
    const password = req.body?.password ?? "";
    const expectedRole = req.body?.expectedRole;

    if (!identifier || !password) {
      return res.status(400).json({ error: "Username and password are required." });
    }

    const normalized = identifier.toLowerCase();
    const userDoc = await UserModel.findOne({
      $or: [{ username: normalized }, { email: normalized }],
    }).lean();

    if (!userDoc) {
      return res.status(401).json({ error: "Invalid username or password." });
    }

    if (userDoc.status === "Suspended") {
      return res
        .status(403)
        .json({ error: "This account has been suspended. Please contact support." });
    }

    const valid = await bcrypt.compare(password, userDoc.passwordHash);
    if (!valid) {
      return res.status(401).json({ error: "Invalid username or password." });
    }

    if (expectedRole === "admin" && userDoc.role !== "admin") {
      return res.status(403).json({ error: "This account does not have Super Admin privileges." });
    }

    const user = {
      id: userDoc.id,
      username: userDoc.username || userDoc.email || "",
      name: userDoc.name,
      email: userDoc.email || "",
      phone: userDoc.phone || "",
      role: userDoc.role,
      instituteName: userDoc.instituteName,
      city: userDoc.city || "",
    };

    const token = await signAuthToken(user);
    attachSessionCookie(res, token);
    return res.json({ user });
  })
);

router.post(
  "/register",
  asyncHandler(async (req, res) => {
    await ensureDatabaseSeeded();

    const name = req.body?.name?.trim();
    const username = req.body?.username?.trim().toLowerCase() ?? "";
    const email = req.body?.email?.trim().toLowerCase() || "";
    const phone = req.body?.phone?.trim() || "";
    const password = req.body?.password ?? "";
    const instituteName = req.body?.instituteName?.trim() || `${name ?? "Tutor"} Classes`;
    const city = req.body?.city?.trim() || "";

    if (!name || username.length < 3 || password.length < 6) {
      return res.status(400).json({
        error: "Name, username (at least 3 characters), and password (at least 6 characters) are required.",
      });
    }

    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return res.status(400).json({ error: "Please enter a valid email address." });
    }

    const existingUsername = await UserModel.findOne({ username }).lean();
    if (existingUsername) {
      return res
        .status(409)
        .json({ error: "This username is already taken. Please choose another." });
    }

    if (email) {
      const existingEmail = await UserModel.findOne({ email }).lean();
      if (existingEmail) {
        return res
          .status(409)
          .json({ error: "An account with this email already exists." });
      }
    }

    const id = `user-${Date.now()}`;
    const passwordHash = await bcrypt.hash(password, 10);

    await UserModel.create({
      id,
      username,
      name,
      ...(email ? { email } : {}),
      phone,
      passwordHash,
      role: "teacher",
      instituteName,
      city,
      status: "Trial",
    });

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

    const user = { id, username, name, email, phone, role: "teacher", instituteName, city };
    clearSessionCookie(res);
    return res.status(201).json({ user });
  })
);

router.post("/logout", (_req, res) => {
  clearSessionCookie(res);
  return res.json({ ok: true });
});

router.get(
  "/me",
  asyncHandler(async (req, res) => {
    const user = await getSessionUser(req);
    return res.json({ user });
  })
);

export default router;
