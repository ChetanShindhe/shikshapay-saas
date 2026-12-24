import mongoose from "mongoose";

let cachedConn = null;
let cachedPromise = null;

export async function connectToDatabase() {
  if (cachedConn && mongoose.connection.readyState === 1) {
    return cachedConn;
  }

  const uri = process.env.MONGODB_URI;
  if (!uri) {
    throw new Error(
      "MONGODB_URI is not configured. Copy backend/.env.example to backend/.env and add your MongoDB Atlas connection string."
    );
  }
  if (
    uri.includes("<username>") ||
    uri.includes("<password>") ||
    uri.includes("<db_password>") ||
    uri.includes("<cluster-url>")
  ) {
    throw new Error(
      "MONGODB_URI in backend/.env still contains placeholders (<db_password>). Replace it with your actual MongoDB Atlas database user password."
    );
  }

  if (!cachedPromise) {
    cachedPromise = mongoose.connect(uri, {
      bufferCommands: false,
      maxPoolSize: 10,
      serverSelectionTimeoutMS: 10000,
    });
  }

  try {
    cachedConn = await cachedPromise;
  } catch (err) {
    cachedPromise = null;
    throw err;
  }

  return cachedConn;
}
