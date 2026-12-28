"use client";
import * as XLSX from "xlsx";

export default function AttendanceExcel({ attendance }: any) {
  const exportExcel = () => {
    const data = (attendance || []).map((a: any) => ({
      Date: a.date,
      "Student Name": a.studentName || a.name,
      "Roll No": a.rollNo,
      Status: a.status,
    }));

    const sheet = XLSX.utils.json_to_sheet(data);
    const book = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(book, sheet, "Attendance");
    XLSX.writeFile(book, "attendance.xlsx");
  };

  const importExcel = async (e: any) => {
    const file = e.target.files[0];
    if (!file) return;
    const buffer = await file.arrayBuffer();
    const book = XLSX.read(buffer);
    const sheet = book.Sheets[book.SheetNames[0]];
    const data = XLSX.utils.sheet_to_json(sheet);
    console.log("Imported:", data);
    alert("Excel import ho gaya, " + data.length + " rows mili");
  };

  return (
    <div style={{ display: "flex", gap: 10 }}>
      <button onClick={exportExcel}>Excel Download</button>
      <input type="file" accept=".xlsx,.xls" onChange={importExcel} />
    </div>
  );
}
