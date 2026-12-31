import dotenv from "dotenv";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
export const serverRoot = path.resolve(here, "..");
export const projectRoot = path.resolve(serverRoot, "..");

// Load .env from the server folder, or from the project root in the flat
// hosting layout. Variables already set by the host (alwaysdata, Render,
// Railway) always win, because dotenv never overwrites process.env.
for (const candidate of [path.join(serverRoot, ".env"), path.join(projectRoot, ".env")]) {
  if (fs.existsSync(candidate)) dotenv.config({ path: candidate });
}

const num = (value, fallback) => {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
};

const bool = (value, fallback = false) => {
  if (value === undefined || value === "") return fallback;
  return String(value).trim().toLowerCase() === "true";
};

export const config = {
  env: process.env.NODE_ENV || "development",
  // Hosting platforms inject the port and the IP the app must listen on.
  // alwaysdata: PORT + IP (or HOST). Locally this falls back to 5000/0.0.0.0.
  port: num(process.env.PORT, 5000),
  host: process.env.IP || process.env.HOST || "0.0.0.0",
  mongoUri: process.env.MONGO_URI || "mongodb://127.0.0.1:27017/kitaabexchange",
  jwtSecret: process.env.JWT_SECRET || "kitaabexchange-dev-secret-change-me",
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || "7d",
  clientOrigins: [
    process.env.CLIENT_ORIGIN || "http://localhost:5173,http://localhost:4173",
    // Render sets RENDER_EXTERNAL_URL to the service's own public address. Picking
    // it up here means the deployed site works without the owner having to
    // guess its URL before the first deploy.
    process.env.RENDER_EXTERNAL_URL || "",
    process.env.PUBLIC_URL || ""
  ]
    .flatMap((value) => String(value).split(","))
    .map((origin) => origin.trim().replace(/\/$/, ""))
    .filter(Boolean),
  requireCollegeVerification: bool(process.env.REQUIRE_COLLEGE_VERIFICATION, false),
  collegeDomains: (process.env.COLLEGE_EMAIL_DOMAINS || "vivekanandcollege.ac.in,vnsgu.ac.in")
    .split(",")
    .map((domain) => domain.trim().toLowerCase())
    .filter(Boolean),
  maxUploadMb: num(process.env.MAX_UPLOAD_MB, 15),
  mailFrom: process.env.MAIL_FROM || "KitaabExchange <no-reply@kitaabexchange.in>",
  // Where the built React app lives. Resolved from the code, not the shell's
  // working directory, so the same build runs from any folder.
  clientDist: process.env.CLIENT_DIST
    ? path.resolve(process.env.CLIENT_DIST)
    : path.join(projectRoot, "client", "dist"),
  // Uploaded PDF notes must survive a restart, so they sit in the account's
  // own disk, not in a temp folder.
  uploadsDir: process.env.UPLOADS_DIR
    ? path.resolve(process.env.UPLOADS_DIR)
    : path.join(projectRoot, "uploads", "notes"),
  // Load the pilot catalogue on the very first boot of an empty database.
  autoSeed: bool(process.env.AUTO_SEED, false),
  smtp: {
    host: process.env.SMTP_HOST || "",
    port: num(process.env.SMTP_PORT, 587),
    user: process.env.SMTP_USER || "",
    pass: process.env.SMTP_PASS || ""
  }
};

export const isProd = config.env === "production";
