import { Router } from "express";
import { INITIAL_TEACHER_SETTINGS } from "../data/seedData.js";
import { requireAuth } from "../middleware/auth.js";
import { asyncHandler } from "../middleware/errorHandler.js";
import { BatchModel, stripMongoIds } from "../models/index.js";
import { getTodayISO } from "../utils/format.js";
import { ensureDatabaseSeeded } from "../utils/seed.js";
import { getConfigData } from "../utils/storeHelpers.js";

const router = Router();
router.use(requireAuth(["teacher", "admin"]));

const VALID_WEEKDAYS = new Set(["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"]);

function sanitizeDays(input) {
  if (!Array.isArray(input)) return ["Mon", "Wed", "Fri", "Sat"];
  const filtered = input.filter((d) => typeof d === "string" && VALID_WEEKDAYS.has(d));
  return filtered.length > 0 ? filtered : ["Mon", "Wed", "Fri", "Sat"];
}

router.get(
  "/",
  asyncHandler(async (_req, res) => {
    await ensureDatabaseSeeded();
    const docs = await BatchModel.find({}).sort({ createdAt: 1 }).lean();
    return res.json({ batches: stripMongoIds(docs) });
  })
);

router.post(
  "/",
  asyncHandler(async (req, res) => {
    await ensureDatabaseSeeded();

    const body = req.body ?? {};
    const name = body.name?.trim();
    const subject = body.subject?.trim();
    const grade = body.grade?.trim();
    const timing = body.timing?.trim();
    const teacherName = body.teacherName?.trim();

    if (!name || !subject || !grade || !timing || !teacherName) {
      return res.status(400).json({
        error: "Batch name, subject, grade, timing, and teacher name are required.",
      });
    }

    const settings = await getConfigData("teacher_settings", INITIAL_TEACHER_SETTINGS);
    const academicYear =
      typeof body.academicYear === "string" && body.academicYear.trim()
        ? body.academicYear.trim()
        : settings.academicYear || String(new Date().getFullYear());

    const batchPayload = {
      id: `batch-${Date.now()}`,
      name,
      subject,
      grade,
      timing,
      teacherName,
      defaultFee: Number(body.defaultFee ?? 2500),
      days: sanitizeDays(body.days),
      academicYear,
      createdAt: getTodayISO(),
    };

    await BatchModel.create(batchPayload);
    return res.status(201).json({ batch: batchPayload });
  })
);

router.patch(
  "/:id",
  asyncHandler(async (req, res) => {
    await ensureDatabaseSeeded();

    const patch = { ...(req.body ?? {}) };
    delete patch.id;
    if (patch.days !== undefined) {
      patch.days = sanitizeDays(patch.days);
    }

    const updated = await BatchModel.findOneAndUpdate(
      { id: req.params.id },
      { $set: patch },
      { new: true }
    );

    if (!updated) {
      return res.status(404).json({ error: "Batch not found." });
    }

    return res.json({ batch: updated.toJSON() });
  })
);

router.delete(
  "/:id",
  asyncHandler(async (req, res) => {
    await ensureDatabaseSeeded();

    const deleted = await BatchModel.findOneAndDelete({ id: req.params.id });
    if (!deleted) {
      return res.status(404).json({ error: "Batch not found." });
    }

    return res.json({ ok: true, id: req.params.id });
  })
);

export default router;
