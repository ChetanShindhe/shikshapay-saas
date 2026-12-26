import "../config/env.js";
import mongoose from "mongoose";
import { resetDatabaseToSeed } from "./seed.js";

async function main() {
  try {
    await resetDatabaseToSeed();
    console.log("[ShikshaPay Backend] All workspace collections cleared. Only App Creator admin account is active.");
  } catch (err) {
    console.error("[ShikshaPay Backend] Seed failed:", err);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
}

main();
