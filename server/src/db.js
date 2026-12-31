import mongoose from "mongoose";
import { config } from "./config.js";

export async function connectDatabase() {
  mongoose.set("strictQuery", true);
  await mongoose.connect(config.mongoUri, { serverSelectionTimeoutMS: Number(process.env.MONGO_TIMEOUT_MS || 8000) });
  console.log(`[db] connected to ${config.mongoUri.replace(/\/\/[^@]*@/, "//***@")}`);
  return mongoose.connection;
}

export async function disconnectDatabase() {
  await mongoose.disconnect();
}
