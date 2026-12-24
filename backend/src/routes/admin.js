import { Router } from "express";
import { INITIAL_ADMIN_SETTINGS } from "../data/seedData.js";
import { requireAuth } from "../middleware/auth.js";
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

    await UserModel.updateOne(
      { email: teacher.email.toLowerCase() },
      { $set: { status: teacher.status } }
    );

    return res.json({ teacher: teacher.toJSON() });
  })
);

router.patch(
  "/plans/:id",
  asyncHandler(async (req, res) => {
    await ensureDatabaseSeeded();

    const patch = { ...(req.body ?? {}) };
    delete patch.id;

    const updated = await PlanModel.findOneAndUpdate(
      { id: req.params.id },
      { $set: patch },
      { new: true }
    );

    if (!updated) {
      return res.status(404).json({ error: "Plan not found." });
    }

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

export default router;
