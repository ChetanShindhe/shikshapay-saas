import { Router } from "express";
import { requireAuth } from "../middleware/auth.js";
import { asyncHandler } from "../middleware/errorHandler.js";
import {
  AppConfigModel,
  AttendanceModel,
  BatchModel,
  InternalExamModel,
  StudentModel,
  UserModel,
  stripMongoIds,
} from "../models/index.js";
import { ensureDatabaseSeeded } from "../utils/seed.js";
import { getTeacherSettingsKey } from "../utils/storeHelpers.js";
import { generateClassWiseMarksPdfBuffer, sanitizePdfFilename } from "../utils/pdfGenerator.js";

const router = Router();
router.use(requireAuth(["principal"]));

function normText(value) {
  return String(value || "").trim().toLowerCase().replace(/\s+/g, " ");
}

async function resolvePrincipalCollegeContext(sessionUser) {
  let principalDoc = await UserModel.findOne({ id: sessionUser.id }).lean();
  if (!principalDoc) {
    return null;
  }

  let collegeCode = String(principalDoc.collegeCode || "").trim().toUpperCase();
  if (!collegeCode) {
    collegeCode = `COL-${Math.floor(1000 + Math.random() * 9000)}`;
    await UserModel.updateOne({ id: principalDoc.id }, { $set: { collegeCode } });
    principalDoc = { ...principalDoc, collegeCode };
  }

  const normalizedInstitute = normText(principalDoc.instituteName);
  const allTeachers = await UserModel.find({ role: "teacher" }).lean();

  const matchedTeachers = allTeachers.filter((t) => {
    const tCode = String(t.collegeCode || "").trim().toUpperCase();
    if (collegeCode && tCode && tCode === collegeCode) return true;
    const tInst = normText(t.instituteName);
    if (normalizedInstitute && tInst && tInst === normalizedInstitute) return true;
    return false;
  });

  return { principalDoc, collegeCode, matchedTeachers };
}

router.get(
  "/overview",
  asyncHandler(async (req, res) => {
    await ensureDatabaseSeeded();
    const ctx = await resolvePrincipalCollegeContext(req.user);
    if (!ctx) {
      return res.status(404).json({ error: "Principal account not found." });
    }

    const { principalDoc, collegeCode, matchedTeachers } = ctx;
    const monthFilter = typeof req.query?.month === "string" ? req.query.month.trim() : "";

    const teacherIds = matchedTeachers.map((t) => t.id);
    const teacherById = new Map(matchedTeachers.map((t) => [t.id, t]));

    if (teacherIds.length === 0) {
      return res.json({
        college: {
          name: principalDoc.instituteName || "My College",
          code: collegeCode,
          city: principalDoc.city || "",
          principalName: principalDoc.name,
        },
        teachers: [],
        internalExams: [],
        classAttendance: [],
        summary: {
          teacherCount: 0,
          classCount: 0,
          studentCount: 0,
          completedExamsCount: 0,
          totalExamsCount: 0,
          overallAttendancePct: null,
        },
      });
    }

    const attendanceQuery = {
      ownerId: { $in: teacherIds },
      ...(monthFilter && monthFilter !== "all" ? { date: { $regex: `^${monthFilter}` } } : {}),
    };

    const [batches, students, attendanceRows, internalExams] = await Promise.all([
      BatchModel.find({ ownerId: { $in: teacherIds } }).sort({ createdAt: 1 }).lean(),
      StudentModel.find({ ownerId: { $in: teacherIds } }).sort({ joinedDate: 1 }).lean(),
      AttendanceModel.find(attendanceQuery).sort({ date: -1 }).lean(),
      InternalExamModel.find({ ownerId: { $in: teacherIds } })
        .sort({ examDate: -1, createdAt: -1 })
        .lean(),
    ]);

    const studentsByBatch = new Map();
    const studentCountsByTeacher = new Map();
    for (const s of students) {
      if (!studentsByBatch.has(s.batchId)) studentsByBatch.set(s.batchId, []);
      studentsByBatch.get(s.batchId).push(s);
      studentCountsByTeacher.set(s.ownerId, (studentCountsByTeacher.get(s.ownerId) ?? 0) + 1);
    }

    const batchCountsByTeacher = new Map();
    for (const b of batches) {
      batchCountsByTeacher.set(b.ownerId, (batchCountsByTeacher.get(b.ownerId) ?? 0) + 1);
    }

    const examCountsByTeacher = new Map();
    for (const ex of internalExams) {
      examCountsByTeacher.set(ex.ownerId, (examCountsByTeacher.get(ex.ownerId) ?? 0) + 1);
    }

    const attByBatch = new Map();
    for (const rec of attendanceRows) {
      if (!attByBatch.has(rec.batchId)) attByBatch.set(rec.batchId, []);
      attByBatch.get(rec.batchId).push(rec);
    }

    let globalPresent = 0;
    let globalTotal = 0;

    const classAttendance = batches.map((batch) => {
      const batchStudents = studentsByBatch.get(batch.id) ?? [];
      const batchAtt = attByBatch.get(batch.id) ?? [];
      const owner = teacherById.get(batch.ownerId);

      const dateBuckets = new Map();
      const studentStats = new Map();

      for (const stu of batchStudents) {
        studentStats.set(stu.id, { attended: 0, absent: 0 });
      }

      let presentCount = 0;
      let absentCount = 0;

      for (const rec of batchAtt) {
        if (!dateBuckets.has(rec.date)) {
          dateBuckets.set(rec.date, { date: rec.date, presentCount: 0, absentCount: 0 });
        }
        const dayStat = dateBuckets.get(rec.date);
        const sStat = studentStats.get(rec.studentId) ?? { attended: 0, absent: 0 };

        if (rec.status === "Present") {
          presentCount++;
          dayStat.presentCount++;
          sStat.attended++;
        } else {
          absentCount++;
          dayStat.absentCount++;
          sStat.absent++;
        }
        studentStats.set(rec.studentId, sStat);
      }

      const totalMarks = presentCount + absentCount;
      globalPresent += presentCount;
      globalTotal += totalMarks;

      const studentRows = batchStudents.map((stu) => {
        const st = studentStats.get(stu.id) ?? { attended: 0, absent: 0 };
        const tot = st.attended + st.absent;
        return {
          studentId: stu.id,
          studentName: stu.name,
          parentName: stu.parentName || "",
          parentPhone: stu.parentPhone || "",
          attended: st.attended,
          absent: st.absent,
          total: tot,
          percentage: tot > 0 ? Math.round((st.attended / tot) * 100) : null,
        };
      });

      const recentDates = Array.from(dateBuckets.values())
        .sort((a, b) => (a.date < b.date ? 1 : -1))
        .slice(0, 15);

      return {
        batchId: batch.id,
        batchName: batch.name,
        subject: batch.subject,
        grade: batch.grade,
        timing: batch.timing,
        academicYear: batch.academicYear || "",
        semester: batch.semester || "",
        teacherId: batch.ownerId,
        teacherName: batch.teacherName || owner?.name || "Teacher",
        totalStudents: batchStudents.length,
        sessionsCount: dateBuckets.size,
        presentCount,
        absentCount,
        percentage: totalMarks > 0 ? Math.round((presentCount / totalMarks) * 100) : null,
        students: studentRows,
        recentDates,
      };
    });

    const teachers = matchedTeachers.map((t) => ({
      id: t.id,
      username: t.username || "",
      name: t.name,
      instituteName: t.instituteName || "",
      city: t.city || "",
      phone: t.phone || "",
      email: t.email || "",
      collegeCode: t.collegeCode || "",
      status: t.status || "Active",
      classCount: batchCountsByTeacher.get(t.id) ?? 0,
      studentCount: studentCountsByTeacher.get(t.id) ?? 0,
      examCount: examCountsByTeacher.get(t.id) ?? 0,
    }));

    const cleanExams = stripMongoIds(internalExams).map((ex) => ({
      ...ex,
      teacherName: ex.teacherName || teacherById.get(ex.ownerId)?.name || "Teacher",
      pdfSentToPrincipal: ex.pdfSentToPrincipal ?? true,
      pdfSentAt: ex.pdfSentAt || ex.publishedAt || "",
      pdfReportNo: ex.pdfReportNo || `PDF-${String(ex.id || "").slice(-6).toUpperCase()}`,
    }));

    return res.json({
      college: {
        name: principalDoc.instituteName || "My College",
        code: collegeCode,
        city: principalDoc.city || "",
        principalName: principalDoc.name,
      },
      teachers,
      internalExams: cleanExams,
      classAttendance,
      summary: {
        teacherCount: teachers.length,
        classCount: batches.length,
        studentCount: students.length,
        completedExamsCount: cleanExams.filter((e) => e.status === "Completed").length,
        totalExamsCount: cleanExams.length,
        overallAttendancePct: globalTotal > 0 ? Math.round((globalPresent / globalTotal) * 100) : null,
      },
    });
  })
);

router.get(
  "/marks/pdf",
  asyncHandler(async (req, res) => {
    await ensureDatabaseSeeded();
    const ctx = await resolvePrincipalCollegeContext(req.user);
    if (!ctx) {
      return res.status(404).json({ error: "Principal account not found." });
    }

    const { principalDoc, matchedTeachers } = ctx;
    const teacherIds = matchedTeachers.map((t) => t.id);
    if (teacherIds.length === 0) {
      return res.status(404).json({ error: "No linked teachers found for this college." });
    }

    const teacherById = new Map(matchedTeachers.map((t) => [t.id, t]));
    const exams = await InternalExamModel.find({ ownerId: { $in: teacherIds } })
      .sort({ batchName: 1, semester: 1, examDate: -1, createdAt: -1 })
      .lean();

    const examIdFilter = typeof req.query?.examId === "string" ? req.query.examId.trim() : "";
    const batchIdFilter = typeof req.query?.batchId === "string" ? req.query.batchId.trim() : "";
    const batchNameFilter =
      typeof req.query?.batchName === "string" ? req.query.batchName.trim() : "";
    const semesterFilter =
      typeof req.query?.semester === "string" ? req.query.semester.trim() : "";
    const teacherFilter =
      typeof req.query?.teacherName === "string" ? req.query.teacherName.trim() : "";
    const examNameFilter =
      typeof req.query?.examName === "string" ? req.query.examName.trim() : "";
    const statusFilter = typeof req.query?.status === "string" ? req.query.status.trim() : "";

    const filtered = stripMongoIds(exams)
      .map((ex) => ({
        ...ex,
        teacherName: ex.teacherName || teacherById.get(ex.ownerId)?.name || "Teacher",
        pdfReportNo: ex.pdfReportNo || `PDF-${String(ex.id || "").slice(-6).toUpperCase()}`,
      }))
      .filter((ex) => {
        if (examIdFilter && ex.id !== examIdFilter) return false;
        if (batchIdFilter && ex.batchId !== batchIdFilter) return false;
        if (batchNameFilter && ex.batchName !== batchNameFilter) return false;
        if (semesterFilter && semesterFilter !== "all" && (ex.semester || "") !== semesterFilter) {
          return false;
        }
        if (teacherFilter && teacherFilter !== "all" && ex.teacherName !== teacherFilter) {
          return false;
        }
        if (examNameFilter && examNameFilter !== "all" && ex.examName !== examNameFilter) {
          return false;
        }
        if (statusFilter && statusFilter !== "all" && ex.status !== statusFilter) {
          return false;
        }
        return true;
      });

    if (filtered.length === 0) {
      return res.status(404).json({ error: "No internal marks records found for PDF export." });
    }

    const labelPart = examIdFilter
      ? `${filtered[0].batchName}_${filtered[0].examName}_${filtered[0].subject}`
      : batchNameFilter || (batchIdFilter ? filtered[0].batchName : "All_Classes_Wise");

    const pdfBuffer = generateClassWiseMarksPdfBuffer({
      collegeName: principalDoc.instituteName || "ShikshaPay College",
      principalName: principalDoc.name || "College Principal",
      title: "CLASS-WISE INTERNAL MARKS REPORT",
      exams: filtered,
    });

    const filename = `${sanitizePdfFilename(`${labelPart}_Internal_Marks`)}.pdf`;
    const disposition = req.query?.inline === "1" ? "inline" : "attachment";
    res.setHeader("Content-Type", "application/pdf");
    res.setHeader("Content-Disposition", `${disposition}; filename="${filename}"`);
    res.setHeader("Cache-Control", "no-store");
    return res.send(pdfBuffer);
  })
);

router.post(
  "/link-teacher",
  asyncHandler(async (req, res) => {
    await ensureDatabaseSeeded();
    const ctx = await resolvePrincipalCollegeContext(req.user);
    if (!ctx) {
      return res.status(404).json({ error: "Principal account not found." });
    }

    const query = typeof req.body?.username === "string" ? req.body.username.trim().toLowerCase() : "";
    if (!query) {
      return res.status(400).json({ error: "Enter teacher username to link." });
    }

    const teacherDoc = await UserModel.findOne({
      role: "teacher",
      $or: [{ username: query }, { email: query }],
    });

    if (!teacherDoc) {
      return res.status(404).json({ error: "No teacher account found with this username." });
    }

    teacherDoc.collegeCode = ctx.collegeCode;
    await teacherDoc.save();

    const settingsKey = getTeacherSettingsKey(teacherDoc.id);
    const existingCfg = await AppConfigModel.findOne({ key: settingsKey }).lean();
    if (existingCfg?.data) {
      await AppConfigModel.updateOne(
        { key: settingsKey },
        { $set: { "data.collegeCode": ctx.collegeCode } }
      );
    }

    return res.json({
      teacher: {
        id: teacherDoc.id,
        username: teacherDoc.username || "",
        name: teacherDoc.name,
        instituteName: teacherDoc.instituteName || "",
      },
    });
  })
);

export default router;
