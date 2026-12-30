import "./config/env.js";
import cookieParser from "cookie-parser";
import cors from "cors";
import express from "express";
import { connectToDatabase } from "./config/db.js";
import { asyncHandler, errorHandler } from "./middleware/errorHandler.js";
import adminRoutes from "./routes/admin.js";
import attendanceRoutes from "./routes/attendance.js";
import authRoutes from "./routes/auth.js";
import batchRoutes from "./routes/batches.js";
import internalMarksRoutes from "./routes/internalMarks.js";
import mandateRoutes from "./routes/mandates.js";
import parentRoutes from "./routes/parent.js";
import paymentRoutes from "./routes/payments.js";
import principalRoutes from "./routes/principal.js";
import studentRoutes from "./routes/students.js";
import timetableRoutes from "./routes/timetable.js";
import whatsappRoutes from "./routes/whatsapp.js";
import workspaceRoutes from "./routes/workspace.js";
import { ensureDatabaseSeeded } from "./utils/seed.js";

const app = express();
const PORT = Number(process.env.PORT || 5000);

const allowedOrigins = (process.env.CORS_ORIGIN || "http://localhost:3000")
  .split(",")
  .map((o) => o.trim())
  .filter(Boolean);

app.use(
  cors({
    origin: allowedOrigins,
    credentials: true,
  })
);
app.use(express.json({ limit: "2mb" }));
app.use(cookieParser());

app.get(
  "/api/health",
  asyncHandler(async (_req, res) => {
    await connectToDatabase();
    res.json({ ok: true, database: "connected", service: "shikshapay-backend" });
  })
);

app.use("/api/auth", authRoutes);
app.use("/api/parent", parentRoutes);
app.use("/api", workspaceRoutes);
app.use("/api/students", studentRoutes);
app.use("/api/batches", batchRoutes);
app.use("/api/internal-marks", internalMarksRoutes);
app.use("/api/timetable", timetableRoutes);
app.use("/api/attendance", attendanceRoutes);
app.use("/api/payments", paymentRoutes);
app.use("/api/mandates", mandateRoutes);
app.use("/api/whatsapp", whatsappRoutes);
app.use("/api/admin", adminRoutes);
app.use("/api/principal", principalRoutes);

app.post("/api/friday", async (req, res) => {
  try {
    const { message } = req.body;
    if (!message) return res.status(400).json({ reply: "Kuch bolo toh sahi." });

    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent?key=${process.env.GEMINI_API_KEY}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          systemInstruction: {
            parts: [{ text: "Tum FRIDAY ho, ShikshaPay app ki AI dost. Hamesha Hinglish me, chhota aur dostana jawab do. Students ki padhai me madad karo." }]
          },
          contents: [{ parts: [{ text: message }] }]
        })
      }
    );

    const data = await response.json();
        console.log("GEMINI REPLY:", JSON.stringify(data));
    const reply = data.candidates?.[0]?.content?.parts?.[0]?.text || "Samajh nahi aaya, dobara bolo.";
    res.json({ reply });
  } catch (err) {
    console.error(err);
    res.status(500).json({ reply: "FRIDAY abhi so rahi hai, thodi der baad try karo." });
  }
});

app.use((_req, res) => {
  res.status(404).json({ error: "API route not found." });
});

app.use(errorHandler);

app.listen(PORT, async () => {
  console.log(`[ShikshaPay Backend] Listening on http://localhost:${PORT}`);
  if (process.env.MONGODB_URI) {
    try {
      await ensureDatabaseSeeded();
      console.log("[ShikshaPay Backend] Connected to MongoDB Atlas and verified seed data.");
    } catch (err) {
      console.warn(
        "[ShikshaPay Backend] Startup MongoDB Atlas check failed:",
        err instanceof Error ? err.message : err
      );
    }
  } else {
    console.warn(
      "[ShikshaPay Backend] MONGODB_URI is not set yet. Add it to backend/.env before making API requests."
    );
  }
});
