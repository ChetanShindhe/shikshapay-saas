import { Router } from "express";
import { requireAuth } from "../middleware/auth.js";
import { asyncHandler } from "../middleware/errorHandler.js";
import { BatchModel, TimetableEntryModel, stripMongoIds } from "../models/index.js";
import { getTodayISO } from "../utils/format.js";
import { ensureDatabaseSeeded } from "../utils/seed.js";
import { buildOwnerFilter, getWorkspaceOwnerId } from "../utils/storeHelpers.js";

const router = Router();
router.use(requireAuth(["teacher", "admin"]));

const VALID_WEEKDAYS = new Set(["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"]);

function sanitizeDayList(body) {
  if (Array.isArray(body?.days)) {
    return Array.from(
      new Set(body.days.filter((d) => typeof d === "string" && VALID_WEEKDAYS.has(d)))
    );
  }
  if (typeof body?.day === "string" && VALID_WEEKDAYS.has(body.day)) {
    return [body.day];
  }
  return [];
}

router.get(
  "/",
  asyncHandler(async (req, res) => {
    await ensureDatabaseSeeded();
    const ownerId = getWorkspaceOwnerId(req.user);
    const docs = await TimetableEntryModel.find(buildOwnerFilter(ownerId))
      .sort({ createdAt: 1 })
      .lean();
    return res.json({ timetableEntries: stripMongoIds(docs) });
  })
);

router.post(
  "/",
  asyncHandler(async (req, res) => {
    await ensureDatabaseSeeded();

    const ownerId = getWorkspaceOwnerId(req.user);
    const body = req.body ?? {};
    const days = sanitizeDayList(body);
    const timeSlot = typeof body.timeSlot === "string" ? body.timeSlot.trim() : "";
    const title = typeof body.title === "string" ? body.title.trim() : "";
    const subject = typeof body.subject === "string" ? body.subject.trim() : "";
    const grade =
      typeof body.grade === "string" && body.grade.trim() ? body.grade.trim() : "General";
    const teacherName =
      typeof body.teacherName === "string" ? body.teacherName.trim() : "";
    const room = typeof body.room === "string" ? body.room.trim() : "";
    const notes = typeof body.notes === "string" ? body.notes.trim() : "";
    const batchId = typeof body.batchId === "string" ? body.batchId.trim() : "";

    if (days.length === 0) {
      return res.status(400).json({ error: "Select at least one weekday." });
    }
    if (!timeSlot || !title || !subject || !teacherName) {
      return res.status(400).json({
        error: "Time slot, class title, subject, and teacher name are required.",
      });
    }

    const baseTs = Date.now();
    const createdAt = new Date().toISOString();
    const payloads = days.map((day, idx) => ({
      id: `tt-${baseTs}-${idx}-${Math.random().toString(36).slice(2, 6)}`,
      ownerId,
      day,
      timeSlot,
      title,
      subject,
      grade,
      teacherName,
      ...(room ? { room } : {}),
      ...(notes ? { notes } : {}),
      ...(batchId ? { batchId } : {}),
      createdAt,
    }));

    await TimetableEntryModel.insertMany(payloads);
    return res.status(201).json({ entries: payloads });
  })
);

router.post(
  "/import-batches",
  asyncHandler(async (req, res) => {
    await ensureDatabaseSeeded();

    const ownerId = getWorkspaceOwnerId(req.user);
    const ownerFilter = buildOwnerFilter(ownerId);
    const replace = Boolean(req.body?.replace);
    const batches = await BatchModel.find(ownerFilter).sort({ createdAt: 1 }).lean();

    if (replace) {
      await TimetableEntryModel.deleteMany(ownerFilter);
    }

    const existing = replace ? [] : await TimetableEntryModel.find(ownerFilter).lean();
    const existingKeys = new Set(
      existing.map((e) => `${e.day}::${e.timeSlot.toLowerCase()}::${e.title.toLowerCase()}`)
    );

    const baseTs = Date.now();
    const createdAt = getTodayISO();
    const toInsert = [];

    batches.forEach((batch, bIdx) => {
      const days =
        Array.isArray(batch.days) && batch.days.length > 0
          ? batch.days
          : bIdx % 2 === 0
            ? ["Mon", "Wed", "Fri", "Sat"]
            : ["Mon", "Tue", "Thu", "Sat"];

      days.forEach((day, dIdx) => {
        if (!VALID_WEEKDAYS.has(day)) return;
        const key = `${day}::${String(batch.timing || "").trim().toLowerCase()}::${String(
          batch.name || ""
        )
          .trim()
          .toLowerCase()}`;
        if (existingKeys.has(key)) return;
        existingKeys.add(key);

        toInsert.push({
          id: `tt-${baseTs}-${bIdx}-${dIdx}-${Math.random().toString(36).slice(2, 5)}`,
          ownerId,
          day,
          timeSlot: batch.timing,
          title: batch.name,
          subject: batch.subject,
          grade: batch.grade,
          teacherName: batch.teacherName,
          batchId: batch.id,
          createdAt,
        });
      });
    });

    if (toInsert.length > 0) {
      await TimetableEntryModel.insertMany(toInsert);
    }

    const allDocs = await TimetableEntryModel.find(ownerFilter).sort({ createdAt: 1 }).lean();
    return res.json({
      entries: stripMongoIds(allDocs),
      addedCount: toInsert.length,
    });
  })
);

router.patch(
  "/:id",
  asyncHandler(async (req, res) => {
    await ensureDatabaseSeeded();

    const body = req.body ?? {};
    const update = {};

    if (body.day !== undefined) {
      if (!VALID_WEEKDAYS.has(body.day)) {
        return res.status(400).json({ error: "Invalid weekday selected." });
      }
      update.day = body.day;
    }

    for (const field of ["timeSlot", "title", "subject", "grade", "teacherName"]) {
      if (body[field] !== undefined) {
        const val = String(body[field]).trim();
        if (!val) {
          return res.status(400).json({ error: `${field} cannot be empty.` });
        }
        update[field] = val;
      }
    }

    const unset = {};
    for (const optField of ["room", "notes", "batchId"]) {
      if (body[optField] !== undefined) {
        const val = String(body[optField]).trim();
        if (val) {
          update[optField] = val;
        } else {
          unset[optField] = 1;
        }
      }
    }

    const mongoUpdate = {
      ...(Object.keys(update).length > 0 ? { $set: update } : {}),
      ...(Object.keys(unset).length > 0 ? { $unset: unset } : {}),
    };

    if (Object.keys(mongoUpdate).length === 0) {
      return res.status(400).json({ error: "No valid fields provided to update." });
    }

    const ownerId = getWorkspaceOwnerId(req.user);
    const updated = await TimetableEntryModel.findOneAndUpdate(
      { id: req.params.id, ...buildOwnerFilter(ownerId) },
      mongoUpdate,
      { new: true }
    );

    if (!updated) {
      return res.status(404).json({ error: "Timetable slot not found." });
    }

    return res.json({ entry: updated.toJSON() });
  })
);

router.delete(
  "/:id",
  asyncHandler(async (req, res) => {
    await ensureDatabaseSeeded();
    const ownerId = getWorkspaceOwnerId(req.user);
    const deleted = await TimetableEntryModel.findOneAndDelete({
      id: req.params.id,
      ...buildOwnerFilter(ownerId),
    });
    if (!deleted) {
      return res.status(404).json({ error: "Timetable slot not found." });
    }
    return res.json({ ok: true, id: req.params.id });
  })
);

router.delete(
  "/",
  asyncHandler(async (req, res) => {
    await ensureDatabaseSeeded();
    const ownerId = getWorkspaceOwnerId(req.user);
    await TimetableEntryModel.deleteMany(buildOwnerFilter(ownerId));
    return res.json({ ok: true });
  })
);

export default router;
