import { Router } from "express";
import { requireAuth } from "../middleware/auth.js";
import { asyncHandler } from "../middleware/errorHandler.js";
import { BatchModel, stripMongoIds } from "../models/index.js";
import { getTodayISO } from "../utils/format.js";
import { ensureDatabaseSeeded } from "../utils/seed.js";
import {
  buildOwnerFilter,
  getTeacherSettings,
  getWorkspaceOwnerId,
} from "../utils/storeHelpers.js";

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
  asyncHandler(async (req, res) => {
    await ensureDatabaseSeeded();
    const ownerId = getWorkspaceOwnerId(req.user);
    const docs = await BatchModel.find(buildOwnerFilter(ownerId))
      .sort({ createdAt: 1 })
      .lean();
    return res.json({ batches: stripMongoIds(docs) });
  })
);

router.post(
  "/",
  asyncHandler(async (req, res) => {
    await ensureDatabaseSeeded();

    const ownerId = getWorkspaceOwnerId(req.user);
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

    const settings = await getTeacherSettings(req.user);
    const academicYear =
      typeof body.academicYear === "string" && body.academicYear.trim()
        ? body.academicYear.trim()
        : settings.academicYear || String(new Date().getFullYear());

    const batchPayload = {
      id: `batch-${Date.now()}`,
      ownerId,
      name,
      subject,
      grade,
      timing,
      teacherName,
      defaultFee: Number(body.defaultFee ?? 2500),
      days: sanitizeDays(body.days),
      academicYear,
      semester: typeof body.semester === "string" ? body.semester.trim() : "",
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

    const ownerId = getWorkspaceOwnerId(req.user);
    const patch = { ...(req.body ?? {}) };
    delete patch.id;
    delete patch.ownerId;
    if (patch.days !== undefined) {
      patch.days = sanitizeDays(patch.days);
    }
    if (patch.semester !== undefined) {
      patch.semester = typeof patch.semester === "string" ? patch.semester.trim() : "";
    }

    const updated = await BatchModel.findOneAndUpdate(
      { id: req.params.id, ...buildOwnerFilter(ownerId) },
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

    const ownerId = getWorkspaceOwnerId(req.user);
    const deleted = await BatchModel.findOneAndDelete({
      id: req.params.id,
      ...buildOwnerFilter(ownerId),
    });
    if (!deleted) {
      return res.status(404).json({ error: "Batch not found." });
    }

    return res.json({ ok: true, id: req.params.id });
  })
);

export default router;
