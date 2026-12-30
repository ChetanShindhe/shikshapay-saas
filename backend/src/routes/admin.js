import { Router } from "express";
import bcrypt from "bcryptjs";
import { INITIAL_ADMIN_SETTINGS, SUBSCRIPTION_PLANS } from "../data/seedData.js";
import { attachSessionCookie, requireAuth, signAuthToken } from "../middleware/auth.js";
import { asyncHandler } from "../middleware/errorHandler.js";
import { AdminTeacherModel, PlanModel, UserModel } from "../models/index.js";
import { ensureDatabaseSeeded } from "../utils/seed.js";
import { getConfigData, setConfigData } from "../utils/storeHelpers.js";

const router = Router();
router.use(requireAuth(["admin"]));

router.patch(
  "/teachers/:id",
  asyncHandler(async (req, res) => {
    await ensureDatabaseSeeded();

    const teacher = await AdminTeacherModel.findOne({ id: req.params.id });
    if (!teacher) {
      return res.status(404).json({ error: "Teacher not found." });
    }

    teacher.status = teacher.status === "Suspended" ? "Active" : "Suspended";
    await teacher.save();

    const userMatchClauses = [];
    if (teacher.ownerId) userMatchClauses.push({ id: teacher.ownerId });
    if (teacher.username) userMatchClauses.push({ username: teacher.username.toLowerCase() });
    if (teacher.email) userMatchClauses.push({ email: teacher.email.toLowerCase() });
    if (userMatchClauses.length > 0) {
      await UserModel.updateOne(
        { $or: userMatchClauses },
        { $set: { status: teacher.status } }
      );
    }

    return res.json({ teacher: teacher.toJSON() });
  })
);

router.patch(
  "/plans/:id",
  asyncHandler(async (req, res) => {
    await ensureDatabaseSeeded();

    const patch = { ...(req.body ?? {}) };
    delete patch.id;

    const basePlan = SUBSCRIPTION_PLANS.find((p) => p.id === req.params.id);
    const existing = await PlanModel.findOne({ id: req.params.id }).lean();

    if (!existing && !basePlan) {
      return res.status(404).json({ error: "Plan not found." });
    }

    const updated = await PlanModel.findOneAndUpdate(
      { id: req.params.id },
      {
        $set: {
          ...(existing ? {} : basePlan),
          ...patch,
          id: req.params.id,
        },
      },
      { upsert: true, new: true }
    );

    return res.json({ plan: updated.toJSON() });
  })
);

router.patch(
  "/settings",
  asyncHandler(async (req, res) => {
    await ensureDatabaseSeeded();

    const current = await getConfigData("admin_settings", INITIAL_ADMIN_SETTINGS);
    const next = { ...current, ...(req.body ?? {}) };
    await setConfigData("admin_settings", next);

    return res.json({ adminSettings: next });
  })
);

router.patch(
  "/credentials",
  asyncHandler(async (req, res) => {
    await ensureDatabaseSeeded();

    const currentPassword = req.body?.currentPassword ?? "";
    const cleanedUsername =
      typeof req.body?.newUsername === "string"
        ? req.body.newUsername.trim().toLowerCase()
        : "";
    const newPassword =
      typeof req.body?.newPassword === "string" ? req.body.newPassword : "";

    if (!currentPassword) {
      return res.status(400).json({ error: "Current password is required." });
    }
    if (!cleanedUsername && !newPassword) {
      return res.status(400).json({ error: "Enter a new username or a new password." });
    }

    const adminUser = await UserModel.findOne({ id: req.user.id });
    if (!adminUser) {
      return res.status(404).json({ error: "App Creator account not found." });
    }

    const valid = await bcrypt.compare(currentPassword, adminUser.passwordHash);
    if (!valid) {
      return res.status(401).json({ error: "Current password is incorrect." });
    }

    if (cleanedUsername) {
      if (cleanedUsername.length < 3) {
        return res.status(400).json({ error: "Username must be at least 3 characters." });
      }
      const conflict = await UserModel.findOne({
        username: cleanedUsername,
        id: { $ne: adminUser.id },
      }).lean();
      if (conflict) {
        return res
          .status(409)
          .json({ error: "This username is already taken by another account." });
      }
      adminUser.username = cleanedUsername;
    }

    if (newPassword) {
      if (newPassword.length < 6) {
        return res.status(400).json({ error: "New password must be at least 6 characters." });
      }
      adminUser.passwordHash = await bcrypt.hash(newPassword, 10);
    }

    adminUser.credentialsCustomized = true;
    await adminUser.save();

    const user = {
      id: adminUser.id,
      username: adminUser.username || adminUser.email || "",
      name: adminUser.name,
      email: adminUser.email || "",
      phone: adminUser.phone || "",
      role: adminUser.role,
      instituteName: adminUser.instituteName,
      city: adminUser.city || "",
    };

    const token = await signAuthToken(user);
    attachSessionCookie(res, token);
    return res.json({ user });
  })
);

export default router;
