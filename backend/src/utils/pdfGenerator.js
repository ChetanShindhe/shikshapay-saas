import { formatIndianDate } from "./format.js";

const PAGE_W = 595.28;
const PAGE_H = 841.89;
const MARGIN_X = 36;
const CONTENT_W = PAGE_W - MARGIN_X * 2;
const BOTTOM_MARGIN = 58;

function toPdfAscii(value) {
  return String(value ?? "")
    .replace(/[\u2013\u2014]/g, "-")
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/\u2022/g, "*")
    .replace(/\u20B9/g, "Rs.")
    .replace(/[\r\n\t]+/g, " ")
    .replace(/[^\x20-\x7E]/g, "")
    .trim();
}

function escapePdfText(value) {
  return toPdfAscii(value)
    .replace(/\\/g, "\\\\")
    .replace(/\(/g, "\\(")
    .replace(/\)/g, "\\)");
}

function fitText(value, maxChars) {
  const clean = toPdfAscii(value);
  if (clean.length <= maxChars) return clean;
  if (maxChars <= 3) return clean.slice(0, maxChars);
  return `${clean.slice(0, maxChars - 3)}...`;
}

export function sanitizePdfFilename(value) {
  const cleaned = toPdfAscii(value)
    .replace(/[^a-zA-Z0-9._-]+/g, "_")
    .replace(/^_+|_+$/g, "");
  return cleaned || "Class_Wise_Internal_Marks";
}

function formatNumColor(rgb) {
  return rgb.map((n) => n.toFixed(3)).join(" ");
}

function createPage(cmds = []) {
  return { cmds };
}

function cmdFillRect(x, yBottom, w, h, rgb) {
  return `q ${formatNumColor(rgb)} rg ${x.toFixed(2)} ${yBottom.toFixed(2)} ${w.toFixed(2)} ${h.toFixed(2)} re f Q`;
}

function cmdStrokeRect(x, yBottom, w, h, rgb, lineWidth = 0.6) {
  return `q ${lineWidth.toFixed(2)} w ${formatNumColor(rgb)} RG ${x.toFixed(2)} ${yBottom.toFixed(2)} ${w.toFixed(2)} ${h.toFixed(2)} re S Q`;
}

function cmdLine(x1, y1, x2, y2, rgb, lineWidth = 0.5) {
  return `q ${lineWidth.toFixed(2)} w ${formatNumColor(rgb)} RG ${x1.toFixed(2)} ${y1.toFixed(2)} m ${x2.toFixed(2)} ${y2.toFixed(2)} l S Q`;
}

function cmdText(x, y, text, opts = {}) {
  const font = opts.font === "bold" ? "F2" : "F1";
  const size = opts.size ?? 9;
  const rgb = opts.color ?? [0.06, 0.09, 0.16];
  const escaped = escapePdfText(text);
  return `BT /${font} ${size.toFixed(1)} Tf ${formatNumColor(rgb)} rg 1 0 0 1 ${x.toFixed(2)} ${y.toFixed(2)} Tm (${escaped}) Tj ET`;
}

function computeExamStats(exam) {
  const marks = Array.isArray(exam.marks) ? exam.marks : [];
  let pass = 0;
  let fail = 0;
  let absent = 0;
  let pending = 0;
  let highest = 0;
  let sum = 0;
  let scoredCount = 0;
  const maxMarks = Math.max(1, Number(exam.maxMarks || 0));
  const passingMarks = Number(exam.passingMarks || 0);

  for (const row of marks) {
    if (row.absent) {
      absent += 1;
      continue;
    }
    if (row.obtainedMarks === null || row.obtainedMarks === undefined || row.obtainedMarks === "") {
      pending += 1;
      continue;
    }
    const val = Number(row.obtainedMarks);
    if (Number.isNaN(val)) {
      pending += 1;
      continue;
    }
    scoredCount += 1;
    sum += val;
    if (val > highest) highest = val;
    if (val >= passingMarks) pass += 1;
    else fail += 1;
  }

  const avgMarks = scoredCount > 0 ? Math.round((sum / scoredCount) * 10) / 10 : null;
  const avgPct =
    scoredCount > 0 ? Math.round((sum / (scoredCount * maxMarks)) * 100) : null;

  return {
    totalStudents: marks.length,
    pass,
    fail,
    absent,
    pending,
    highest,
    avgMarks,
    avgPct,
    maxMarks,
    passingMarks,
  };
}

function groupExamsClassWise(exams) {
  const groups = new Map();
  for (const exam of exams) {
    const key = `${exam.batchId || ""}::${toPdfAscii(exam.batchName || "Class").toLowerCase()}`;
    if (!groups.has(key)) {
      groups.set(key, {
        batchName: exam.batchName || "Class",
        academicYear: exam.academicYear || "",
        exams: [],
      });
    }
    groups.get(key).exams.push(exam);
  }
  return Array.from(groups.values());
}

function buildPdfBytes(pages) {
  const objects = [];
  const totalPages = pages.length;

  objects.push(`<< /Type /Catalog /Pages 2 0 R >>`);

  const pageObjNumbers = pages.map((_, idx) => 5 + idx * 2);
  objects.push(
    `<< /Type /Pages /Count ${totalPages} /Kids [${pageObjNumbers.map((n) => `${n} 0 R`).join(" ")}] >>`
  );

  objects.push(`<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>`);
  objects.push(`<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>`);

  for (let i = 0; i < pages.length; i++) {
    const pageObjNum = 5 + i * 2;
    const contentObjNum = pageObjNum + 1;
    const streamData = pages[i].cmds.join("\n");
    const streamLen = Buffer.byteLength(streamData, "latin1");

    objects.push(
      `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${PAGE_W} ${PAGE_H}] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents ${contentObjNum} 0 R >>`
    );
    objects.push(`<< /Length ${streamLen} >>\nstream\n${streamData}\nendstream`);
  }

  const chunks = [];
  let offset = 0;

  function pushStr(str) {
    const buf = Buffer.from(str, "latin1");
    chunks.push(buf);
    offset += buf.length;
  }

  pushStr("%PDF-1.4\n");

  const offsets = [0];
  for (let i = 0; i < objects.length; i++) {
    offsets.push(offset);
    pushStr(`${i + 1} 0 obj\n${objects[i]}\nendobj\n`);
  }

  const xrefOffset = offset;
  pushStr(`xref\n0 ${objects.length + 1}\n`);
  pushStr("0000000000 65535 f \n");
  for (let i = 1; i <= objects.length; i++) {
    pushStr(`${String(offsets[i]).padStart(10, "0")} 00000 n \n`);
  }

  pushStr(
    `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF\n`
  );

  return Buffer.concat(chunks);
}

export function generateClassWiseMarksPdfBuffer({
  collegeName = "ShikshaPay College",
  principalName = "College Principal",
  title = "CLASS-WISE INTERNAL MARKS REPORT",
  exams = [],
}) {
  const safeCollege = fitText(collegeName || "ShikshaPay College", 52);
  const safePrincipal = fitText(principalName || "College Principal", 32);
  const generatedLabel = formatIndianDate(new Date().toISOString().slice(0, 10));
  const classGroups = groupExamsClassWise(exams);

  const pages = [];
  let currentPage = createPage();
  let y = 805;

  function flushNewPage(continuationTitle = "") {
    pages.push(currentPage);
    currentPage = createPage();
    y = 805;
    if (continuationTitle) {
      currentPage.cmds.push(cmdFillRect(MARGIN_X, y - 26, CONTENT_W, 26, [0.06, 0.09, 0.16]));
      currentPage.cmds.push(
        cmdText(MARGIN_X + 10, y - 17, fitText(continuationTitle, 82), {
          font: "bold",
          size: 9.5,
          color: [1, 1, 1],
        })
      );
      y -= 36;
    }
  }

  function drawTableHeader() {
    const h = 20;
    currentPage.cmds.push(cmdFillRect(MARGIN_X, y - h, CONTENT_W, h, [0.12, 0.16, 0.23]));
    const ty = y - 13;
    const white = [1, 1, 1];
    currentPage.cmds.push(cmdText(MARGIN_X + 6, ty, "#", { font: "bold", size: 8, color: white }));
    currentPage.cmds.push(
      cmdText(MARGIN_X + 28, ty, "Student Name", { font: "bold", size: 8, color: white })
    );
    currentPage.cmds.push(
      cmdText(MARGIN_X + 170, ty, "Registered Mobile", { font: "bold", size: 8, color: white })
    );
    currentPage.cmds.push(
      cmdText(MARGIN_X + 266, ty, "Obtained", { font: "bold", size: 8, color: white })
    );
    currentPage.cmds.push(
      cmdText(MARGIN_X + 332, ty, "Passing", { font: "bold", size: 8, color: white })
    );
    currentPage.cmds.push(
      cmdText(MARGIN_X + 382, ty, "%", { font: "bold", size: 8, color: white })
    );
    currentPage.cmds.push(
      cmdText(MARGIN_X + 418, ty, "Result", { font: "bold", size: 8, color: white })
    );
    currentPage.cmds.push(
      cmdText(MARGIN_X + 468, ty, "Remarks", { font: "bold", size: 8, color: white })
    );
    y -= h;
  }

  function drawPageBanner(batchHeading) {
    const bannerH = 48;
    currentPage.cmds.push(cmdFillRect(MARGIN_X, y - bannerH, CONTENT_W, bannerH, [0.06, 0.09, 0.16]));
    currentPage.cmds.push(
      cmdText(MARGIN_X + 12, y - 19, safeCollege.toUpperCase(), {
        font: "bold",
        size: 12.5,
        color: [1, 1, 1],
      })
    );
    currentPage.cmds.push(
      cmdText(
        MARGIN_X + 12,
        y - 34,
        `${fitText(title, 44)}  |  ${fitText(batchHeading, 26)}`,
        {
          font: "normal",
          size: 8.5,
          color: [0.8, 0.88, 0.94],
        }
      )
    );
    currentPage.cmds.push(
      cmdText(MARGIN_X + CONTENT_W - 145, y - 19, `Date: ${generatedLabel}`, {
        font: "normal",
        size: 8.5,
        color: [0.8, 0.88, 0.94],
      })
    );
    currentPage.cmds.push(
      cmdText(MARGIN_X + CONTENT_W - 145, y - 34, `To: ${fitText(safePrincipal, 20)}`, {
        font: "normal",
        size: 8.5,
        color: [0.65, 0.95, 0.82],
      })
    );
    y -= bannerH + 10;
  }

  if (classGroups.length === 0) {
    drawPageBanner("No Records");
    currentPage.cmds.push(
      cmdText(MARGIN_X + 10, y - 20, "No internal marks records found for this selection.", {
        font: "normal",
        size: 10,
      })
    );
    pages.push(currentPage);
  } else {
    let firstSection = true;

    for (const group of classGroups) {
      if (!firstSection) {
        flushNewPage();
      }
      firstSection = false;
      drawPageBanner(group.batchName);

      for (let exIdx = 0; exIdx < group.exams.length; exIdx++) {
        const exam = group.exams[exIdx];
        const stats = computeExamStats(exam);

        if (exIdx > 0) {
          if (y < 260) {
            flushNewPage();
            drawPageBanner(group.batchName);
          } else {
            y -= 16;
          }
        }

        const metaH = 52;
        if (y - metaH - 60 < BOTTOM_MARGIN) {
          flushNewPage();
          drawPageBanner(group.batchName);
        }

        currentPage.cmds.push(cmdFillRect(MARGIN_X, y - metaH, CONTENT_W, metaH, [0.97, 0.98, 0.99]));
        currentPage.cmds.push(cmdStrokeRect(MARGIN_X, y - metaH, CONTENT_W, metaH, [0.82, 0.86, 0.91], 0.7));

        const dark = [0.06, 0.09, 0.16];
        const muted = [0.35, 0.4, 0.48];
        const examSem = exam.semester ? ` (${exam.semester})` : "";
        const reportNo = exam.pdfReportNo || `PDF-${String(exam.id || "").slice(-6).toUpperCase()}`;

        currentPage.cmds.push(
          cmdText(
            MARGIN_X + 10,
            y - 15,
            `Class: ${fitText(`${exam.batchName}${examSem}`, 28)}`,
            { font: "bold", size: 9, color: dark }
          )
        );
        currentPage.cmds.push(
          cmdText(MARGIN_X + 225, y - 15, `Internal: ${fitText(exam.examName, 20)}`, {
            font: "bold",
            size: 9,
            color: dark,
          })
        );
        currentPage.cmds.push(
          cmdText(MARGIN_X + 390, y - 15, `Faculty: ${fitText(exam.teacherName, 18)}`, {
            font: "normal",
            size: 8.5,
            color: muted,
          })
        );

        currentPage.cmds.push(
          cmdText(MARGIN_X + 10, y - 30, `Subject: ${fitText(exam.subject, 26)}`, {
            font: "normal",
            size: 8.5,
            color: dark,
          })
        );
        currentPage.cmds.push(
          cmdText(
            MARGIN_X + 225,
            y - 30,
            `Max Marks: ${stats.maxMarks}   |   Passing Marks: ${stats.passingMarks}`,
            { font: "normal", size: 8.5, color: dark }
          )
        );
        currentPage.cmds.push(
          cmdText(MARGIN_X + 415, y - 30, `Date: ${formatIndianDate(exam.examDate)}`, {
            font: "normal",
            size: 8.5,
            color: muted,
          })
        );

        currentPage.cmds.push(
          cmdText(
            MARGIN_X + 10,
            y - 44,
            `Total: ${stats.totalStudents}  |  Pass: ${stats.pass}  |  Fail: ${stats.fail}  |  Absent: ${stats.absent}  |  Highest: ${stats.highest}/${stats.maxMarks}  |  Avg: ${stats.avgPct !== null ? `${stats.avgPct}%` : "N/A"}`,
            { font: "bold", size: 8, color: [0.04, 0.45, 0.36] }
          )
        );
        currentPage.cmds.push(
          cmdText(MARGIN_X + 415, y - 44, `Ref: ${fitText(reportNo, 16)}`, {
            font: "normal",
            size: 7.5,
            color: muted,
          })
        );

        y -= metaH + 6;
        drawTableHeader();

        const rows = Array.isArray(exam.marks) ? exam.marks : [];
        if (rows.length === 0) {
          const rh = 20;
          currentPage.cmds.push(cmdStrokeRect(MARGIN_X, y - rh, CONTENT_W, rh, [0.85, 0.88, 0.92], 0.5));
          currentPage.cmds.push(
            cmdText(MARGIN_X + 10, y - 13, "No student marks entered for this internal exam.", {
              font: "normal",
              size: 8.5,
              color: muted,
            })
          );
          y -= rh;
        } else {
          for (let idx = 0; idx < rows.length; idx++) {
            const rh = 18;
            if (y - rh < BOTTOM_MARGIN + 22) {
              flushNewPage(`${exam.batchName}${examSem} - ${exam.examName} (${exam.subject}) Continued`);
              drawTableHeader();
            }

            const entry = rows[idx];
            if (idx % 2 === 1) {
              currentPage.cmds.push(cmdFillRect(MARGIN_X, y - rh, CONTENT_W, rh, [0.97, 0.98, 0.99]));
            }
            currentPage.cmds.push(
              cmdLine(MARGIN_X, y - rh, MARGIN_X + CONTENT_W, y - rh, [0.88, 0.9, 0.93], 0.4)
            );

            const numVal =
              !entry.absent &&
              entry.obtainedMarks !== null &&
              entry.obtainedMarks !== undefined &&
              entry.obtainedMarks !== ""
                ? Number(entry.obtainedMarks)
                : null;
            const validNum = numVal !== null && !Number.isNaN(numVal) ? numVal : null;
            const pct =
              validNum !== null ? Math.round((validNum / stats.maxMarks) * 100) : null;

            let resultLabel = "PENDING";
            let resultColor = [0.45, 0.49, 0.55];
            if (entry.absent) {
              resultLabel = "ABSENT";
              resultColor = [0.55, 0.35, 0.05];
            } else if (validNum !== null) {
              if (validNum >= stats.passingMarks) {
                resultLabel = "PASS";
                resultColor = [0.02, 0.48, 0.34];
              } else {
                resultLabel = "FAIL";
                resultColor = [0.76, 0.12, 0.24];
              }
            }

            const ty = y - 12.5;
            currentPage.cmds.push(cmdText(MARGIN_X + 6, ty, String(idx + 1), { size: 8 }));
            currentPage.cmds.push(
              cmdText(MARGIN_X + 28, ty, fitText(entry.studentName, 25), { font: "bold", size: 8 })
            );
            currentPage.cmds.push(
              cmdText(MARGIN_X + 170, ty, fitText(entry.parentPhone || "-", 14), {
                size: 8,
                color: muted,
              })
            );
            currentPage.cmds.push(
              cmdText(
                MARGIN_X + 266,
                ty,
                entry.absent ? "AB" : validNum !== null ? `${validNum} / ${stats.maxMarks}` : "-",
                { font: "bold", size: 8 }
              )
            );
            currentPage.cmds.push(
              cmdText(MARGIN_X + 332, ty, String(stats.passingMarks), { size: 8, color: muted })
            );
            currentPage.cmds.push(
              cmdText(MARGIN_X + 382, ty, pct !== null ? `${pct}%` : "-", { size: 8 })
            );
            currentPage.cmds.push(
              cmdText(MARGIN_X + 418, ty, resultLabel, {
                font: "bold",
                size: 8,
                color: resultColor,
              })
            );
            currentPage.cmds.push(
              cmdText(MARGIN_X + 468, ty, fitText(entry.remarks || "-", 10), {
                size: 7.5,
                color: muted,
              })
            );

            y -= rh;
          }
        }

        if (y - 34 < BOTTOM_MARGIN) {
          flushNewPage(`${exam.batchName} - Verification`);
        }
        y -= 22;
        currentPage.cmds.push(
          cmdLine(MARGIN_X + 10, y, MARGIN_X + 165, y, [0.55, 0.6, 0.68], 0.6)
        );
        currentPage.cmds.push(
          cmdText(MARGIN_X + 10, y - 11, `Faculty: ${fitText(exam.teacherName, 24)}`, {
            size: 7.5,
            color: muted,
          })
        );

        currentPage.cmds.push(
          cmdLine(MARGIN_X + CONTENT_W - 175, y, MARGIN_X + CONTENT_W - 10, y, [0.55, 0.6, 0.68], 0.6)
        );
        currentPage.cmds.push(
          cmdText(
            MARGIN_X + CONTENT_W - 175,
            y - 11,
            `Principal: ${fitText(safePrincipal, 22)}`,
            { size: 7.5, color: muted }
          )
        );
        y -= 18;
      }
    }

    pages.push(currentPage);
  }

  for (let i = 0; i < pages.length; i++) {
    pages[i].cmds.push(cmdLine(MARGIN_X, 38, MARGIN_X + CONTENT_W, 38, [0.85, 0.88, 0.92], 0.5));
    pages[i].cmds.push(
      cmdText(
        MARGIN_X,
        26,
        `ShikshaPay College Portal * Verified Class-Wise Internal Marks PDF`,
        { size: 7.5, color: [0.45, 0.5, 0.58] }
      )
    );
    pages[i].cmds.push(
      cmdText(MARGIN_X + CONTENT_W - 65, 26, `Page ${i + 1} of ${pages.length}`, {
        size: 7.5,
        color: [0.45, 0.5, 0.58],
      })
    );
  }

  return buildPdfBytes(pages);
}
