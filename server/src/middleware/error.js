import { ApiError } from "../utils/ApiError.js";
import { isProd } from "../config.js";

export const notFoundHandler = (req, res) => {
  res.status(404).json({ error: `Route ${req.method} ${req.originalUrl} not found` });
};

export const errorHandler = (error, _req, res, _next) => {
  if (error instanceof ApiError) {
    return res.status(error.status).json({ error: error.message, details: error.details });
  }
  if (error && error.name === "ValidationError") {
    const details = Object.fromEntries(
      Object.entries(error.errors || {}).map(([key, value]) => [key, value.message])
    );
    return res.status(400).json({ error: "Please check the highlighted fields", details });
  }
  if (error && error.code === 11000) {
    return res.status(409).json({ error: "That record already exists", details: error.keyValue });
  }
  if (error && error.name === "CastError") {
    return res.status(400).json({ error: "Invalid id" });
  }
  if (error && error.code === "LIMIT_FILE_SIZE") {
    return res.status(413).json({ error: "File is too large" });
  }
  console.error("[error]", error);
  res.status(500).json({ error: isProd ? "Something went wrong" : error.message });
};
