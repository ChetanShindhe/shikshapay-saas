"use client";

import React, { useEffect, useMemo, useState } from "react";
import { Save, Send } from "lucide-react";
import { useApp } from "@/context/AppContext";

type MarkRecord = {
  id: string;
  batchId: string;
  internal: string;
  subject: string;
  studentId: string;
  marks: number;
  maxMarks: number;
  createdAt: string;
};

const STORAGE_KEY = "internals-marks";

export default function InternalsMarks() {
  const { batches, students, settings, sendWhatsAppSimulation, showToast } =
    useApp();

  const [batchId, setBatchId] = useState<string>(batches[0]?.id ?? "");
  const [internal, setInternal] = useState("Internal 1");
  const [subject, setSubject] = useState("");
  const [maxMarks, setMaxMarks] = useState(20);
  const [marks, setMarks] = useState<Record<string, string>>({});
  const [saved, setSaved] = useState<MarkRecord[]>([]);

  useEffect(() => {
    if (!batchId && batches.length > 0) setBatchId(batches[0].id);
  }, [batches, batchId]);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) setSaved(JSON.parse(raw));
    } catch {}
  }, []);

  const batchStudents = useMemo(
    () => students.filter((s) => s.batchId === batchId),
    [students, batchId]
  );

  const selectedBatch = batches.find((b) => b.id === batchId);

  const persist = (rows: MarkRecord[]) => {
    setSaved(rows);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(rows));
  };

  const buildRecords = (): MarkRecord[] | null => {
    if (!subject.trim()) {
      showToast({
        title: "Subject likho",
        description: "Pehle subject ka naam likho, jaise DBMS.",
        variant: "info",
      });
      return null;
    }
    const rows: MarkRecord[] = [];
    for (const stu of batchStudents) {
      const value = marks[stu.id];
      if (value === undefined || value === "") continue;
      const num = Number(value);
      if (Number.isNaN(num) || num < 0 || num > maxMarks) {
        showToast({
          title: "Marks galat hai",
          description: `${stu.name} ke marks 0 se ${maxMarks} ke beech hone chahiye.`,
          variant: "info",
        });
        return null;
      }
      rows.push({
        id: `${batchId}::${internal}::${subject.trim()}::${stu.id}`,
        batchId,
        internal,
        subject: subject.trim(),
        studentId: stu.id,
        marks: num,
        maxMarks,
        createdAt: new Date().toISOString(),
      });
    }
    if (rows.length === 0) {
      showToast({
        title: "Marks bharo",
        description: "Kam se kam ek student ke marks likho.",
        variant: "info",
      });
      return null;
    }
    return rows;
  };

  const handleSave = () => {
    const rows = buildRecords();
    if (!rows) return;
    const ids = new Set(rows.map((r) => r.id));
    persist([...saved.filter((r) => !ids.has(r.id)), ...rows]);
    showToast({
      title: "Marks save ho gaye",
      description: `${rows.length} student ke ${internal} marks save hue.`,
      variant: "success",
    });
  };
    const handleSendToParents = async () => {
    const rows = buildRecords();
    if (!rows) return;

    const ids = new Set(rows.map((r) => r.id));
    persist([...saved.filter((r) => !ids.has(r.id)), ...rows]);

    let sent = 0;
    for (const row of rows) {
      const stu = batchStudents.find((s) => s.id === row.studentId);
      if (!stu) continue;
      const percent = Math.round((row.marks / row.maxMarks) * 100);
      const msg =
        `Namaste ${stu.parentName},\n\n` +
        `${settings.instituteName} se suchna hai ki aapke bacche ${stu.name} ` +
        `(${selectedBatch?.name ?? "class"}) ke ${row.internal} me ` +
        `${row.subject} subject me ${row.maxMarks} me se ${row.marks} marks aaye hai (${percent}%).\n\n` +
        `Dhanyavaad.`;
      const log = await sendWhatsAppSimulation(
        stu.id,
        `${row.internal} Marks - ${row.subject}`,
        msg
      );
      if (log) sent += 1;
    }

    showToast({
      title: "Parents ko bhej diya",
      description: `${sent} parent ko WhatsApp par marks bhej diye gaye.`,
      variant: "whatsapp",
    });
  };

  const savedForSelection = saved.filter(
    (r) =>
      r.batchId === batchId &&
      r.internal === internal &&
      r.subject.toLowerCase() === subject.trim().toLowerCase()
  );

  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-xl font-bold">Internals Marks</h2>
        <p className="text-sm text-slate-500">
          Teacher marks bharega aur parents ko WhatsApp par bhej sakega.
        </p>
      </div>

      <div className="flex flex-wrap gap-3">
        <select
          value={batchId}
          onChange={(e) => setBatchId(e.target.value)}
          className="rounded-lg border px-3 py-2"
        >
          {batches.map((b) => (
            <option key={b.id} value={b.id}>
              {b.name}
            </option>
          ))}
        </select>

        <select
          value={internal}
          onChange={(e) => setInternal(e.target.value)}
          className="rounded-lg border px-3 py-2"
        >
          <option>Internal 1</option>
          <option>Internal 2</option>
          <option>Internal 3</option>
          <option>Internal 4</option>
          <option>Internal 5</option>
        </select>

        <input
          value={subject}
          onChange={(e) => setSubject(e.target.value)}
          placeholder="Subject, jaise DBMS"
          className="rounded-lg border px-3 py-2"
        />

        <select
          value={maxMarks}
          onChange={(e) => setMaxMarks(Number(e.target.value))}
          className="rounded-lg border px-3 py-2"
        >
          <option value={10}>Out of 10</option>
          <option value={20}>Out of 20</option>
          <option value={25}>Out of 25</option>
          <option value={30}>Out of 30</option>
          <option value={50}>Out of 50</option>
        </select>
      </div>
            <div className="space-y-2">
        {batchStudents.length === 0 && (
          <p className="rounded-lg bg-slate-50 p-4 text-center text-sm text-slate-500">
            Is batch me koi student nahi hai.
          </p>
        )}

        {batchStudents.map((stu) => (
          <div
            key={stu.id}
            className="flex items-center justify-between gap-3 rounded-xl border p-3"
          >
            <div>
              <p className="font-medium">{stu.name}</p>
              <p className="text-xs text-slate-500">
                Parent: {stu.parentName} (+91 {stu.parentPhone})
              </p>
            </div>
            <div className="flex items-center gap-2">
              <input
                type="number"
                min={0}
                max={maxMarks}
                value={marks[stu.id] ?? ""}
                onChange={(e) =>
                  setMarks((prev) => ({ ...prev, [stu.id]: e.target.value }))
                }
                placeholder="Marks"
                className="w-24 rounded-lg border px-3 py-2 text-center"
              />
              <span className="text-sm text-slate-500">/ {maxMarks}</span>
            </div>
          </div>
        ))}
      </div>

      <div className="flex flex-wrap gap-3">
        <button
          onClick={handleSave}
          className="flex-1 rounded-xl bg-slate-800 py-3 font-medium text-white"
        >
          <Save className="mr-1 inline h-4 w-4" /> Save Marks
        </button>
        <button
          onClick={handleSendToParents}
          className="flex-1 rounded-xl bg-green-600 py-3 font-medium text-white"
        >
          <Send className="mr-1 inline h-4 w-4" /> Send to Parents
        </button>
      </div>

      {savedForSelection.length > 0 && (
        <div className="rounded-xl bg-slate-50 p-4">
          <h3 className="font-bold">
            Saved: {internal} - {subject}
          </h3>
          <div className="mt-2 space-y-1 text-sm">
            {savedForSelection.map((r) => {
              const stu = students.find((s) => s.id === r.studentId);
              return (
                <div key={r.id} className="flex justify-between">
                  <span>{stu?.name ?? "Student"}</span>
                  <span className="font-medium">
                    {r.marks} / {r.maxMarks}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
