import { AttendanceModel } from "../models/index.js";

/**
 * Computes cumulative attendance stats from the 1st recorded class for each requested studentId.
 */
export async function getCumulativeAttendanceMap(studentIds) {
  const statsMap = new Map();
  if (!Array.isArray(studentIds) || studentIds.length === 0) {
    return statsMap;
  }

  const rows = await AttendanceModel.aggregate([
    { $match: { studentId: { $in: studentIds } } },
    {
      $group: {
        _id: "$studentId",
        attended: {
          $sum: { $cond: [{ $eq: ["$status", "Present"] }, 1, 0] },
        },
        absent: {
          $sum: { $cond: [{ $eq: ["$status", "Absent"] }, 1, 0] },
        },
      },
    },
  ]);

  for (const row of rows) {
    const attended = row.attended ?? 0;
    const absent = row.absent ?? 0;
    const total = attended + absent;
    const percentage = total > 0 ? Math.round((attended / total) * 100) : 0;
    statsMap.set(row._id, { total, attended, absent, percentage });
  }

  return statsMap;
}

export function buildAbsentAlertContent({
  parentName,
  studentName,
  batchName,
  dateLabel,
  timing,
  instituteName,
  stats,
}) {
  const total = stats?.total > 0 ? stats.total : 1;
  const attended = stats?.attended ?? 0;
  const pct = stats?.percentage ?? 0;
  return `Namaste ${parentName} ji, your son/daughter ${studentName} is ABSENT today for ${batchName} on ${dateLabel} (${timing}) at ${instituteName}. His/her attendance percentage from 1st class is ${pct}% (${attended}/${total} classes attended).`;
}
