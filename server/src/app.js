import express from "express";
import cors from "cors";
import helmet from "helmet";
import compression from "compression";
import morgan from "morgan";
import cookieParser from "cookie-parser";
import rateLimit from "express-rate-limit";
import path from "node:path";
import fs from "node:fs";
import mongoose from "mongoose";
import { config, isProd } from "./config.js";
import authRoutes from "./routes/auth.js";
import bookRoutes from "./routes/books.js";
import noteRoutes from "./routes/notes.js";
import bundleRoutes from "./routes/bundles.js";
import chatRoutes from "./routes/chats.js";
import offerRoutes from "./routes/offers.js";
import requestRoutes from "./routes/requests.js";
import notificationRoutes from "./routes/notifications.js";
import reportRoutes from "./routes/reports.js";
import adminRoutes from "./routes/admin.js";
import publicRoutes from "./routes/public.js";
import { errorHandler, notFoundHandler } from "./middleware/error.js";
import { notesDirectory } from "./middleware/upload.js";

export function createApp() {
  const app = express();

  app.set("trust proxy", 1);
  app.use(
    helmet({
      crossOriginResourcePolicy: { policy: "cross-origin" },
      contentSecurityPolicy: false
    })
  );
  app.use(
    cors({
      origin: (origin, callback) => {
        if (!origin || !isProd || config.clientOrigins.includes(origin)) return callback(null, true);
        return callback(null, false);
      },
      credentials: true
    })
  );
  app.use(compression());
  app.use(express.json({ limit: "1mb" }));
  app.use(express.urlencoded({ extended: true }));
  app.use(cookieParser());
  if (!isProd) app.use(morgan("dev"));

  app.use("/api/auth", rateLimit({ windowMs: 10 * 60 * 1000, max: 60, standardHeaders: true, legacyHeaders: false }));

  app.use("/uploads/notes", express.static(notesDirectory, { maxAge: "1d" }));

  app.get("/api/health", (_req, res) =>
    res.json({
      ok: true,
      service: "kitaabexchange-api",
      env: config.env,
      database: mongoose.connection.readyState === 1 ? "connected" : "disconnected",
      time: new Date().toISOString()
    })
  );

  // If the database is not reachable, say so instead of leaving every request
  // hanging until it times out. The site itself still loads, so the reason is
  // readable on the page and in the site logs.
  app.use("/api", (req, res, next) => {
    if (mongoose.connection.readyState === 1) return next();
    return res.status(503).json({
      error:
        "Database not connected. Check MONGO_URI in the site environment variables, and that the database user and network access are correct."
    });
  });

  app.use("/api", publicRoutes);
  app.use("/api/auth", authRoutes);
  app.use("/api/books", bookRoutes);
  app.use("/api/notes", noteRoutes);
  app.use("/api/bundles", bundleRoutes);
  app.use("/api/chats", chatRoutes);
  app.use("/api/offers", offerRoutes);
  app.use("/api/requests", requestRoutes);
  app.use("/api/notifications", notificationRoutes);
  app.use("/api/reports", reportRoutes);
  app.use("/api/admin", adminRoutes);

  // Serve the built client when it exists, so `npm run build && npm start`
  // gives a single port deployment.
  const clientDist = config.clientDist;
  if (fs.existsSync(path.join(clientDist, "index.html"))) {
    app.use(express.static(clientDist, { maxAge: "1h", index: false }));
    app.get(/^(?!\/api|\/uploads|\/socket\.io).*/, (req, res, next) => {
      if (req.method !== "GET") return next();
      res.sendFile(path.join(clientDist, "index.html"), (error) => {
        if (error) next();
      });
    });
  } else {
    app.get("/", (_req, res) =>
      res
        .status(500)
        .type("text")
        .send(
          "The built website is missing. Upload the client/dist folder next to the server folder, then restart the site."
        )
    );
  }

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
