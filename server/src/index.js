import http from "node:http";
import { createApp } from "./app.js";
import { connectDatabase } from "./db.js";
import { attachSockets } from "./sockets/index.js";
import { config } from "./config.js";

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * On a shared host the database lives on another machine, so the first
 * connection can fail for a minute while it wakes up, or because a network
 * access rule was just saved. Retry in the background instead of crashing:
 * a crash shows the visitor an empty "connection refused" page, which hides
 * the real reason.
 */
async function connectWithRetry({ attempts = 6, delayMs = 4000 } = {}) {
  for (let attempt = 1; attempt <= attempts; attempt += 1) {
    try {
      await connectDatabase();
      return true;
    } catch (error) {
      console.error(`[db] attempt ${attempt}/${attempts} failed: ${error.message}`);
      if (attempt === attempts) break;
      await sleep(delayMs);
    }
  }
  return false;
}

async function main() {
  const connected = await connectWithRetry();

  if (!connected) {
    console.error(
      [
        "[db] MongoDB is not reachable, so the site will answer 503 on /api.",
        "  Check MONGO_URI, the database user's password, and the network access list.",
        "  The server keeps running and retries the connection every 60 seconds."
      ].join("\n")
    );
  }

  const app = createApp();
  const server = http.createServer(app);
  const io = attachSockets(server);
  app.set("io", io);

  if (connected && config.autoSeed) {
    try {
      const { autoSeedIfEmpty } = await import("./seed/index.js");
      await autoSeedIfEmpty();
    } catch (error) {
      console.error(`[seed] skipped: ${error.message}`);
    }
  }

  if (!connected) {
    const retry = setInterval(async () => {
      const mongoose = await import("mongoose");
      if (mongoose.default.connection.readyState === 1) return clearInterval(retry);
      try {
        await connectDatabase();
        clearInterval(retry);
        if (config.autoSeed) {
          const { autoSeedIfEmpty } = await import("./seed/index.js");
          await autoSeedIfEmpty();
        }
      } catch {
        /* keep waiting */
      }
    }, 60000);
    retry.unref?.();
  }

  server.listen(config.port, config.host, () => {
    const shownHost = config.host.includes(":") ? `[${config.host}]` : config.host;
    console.log(`KitaabExchange API ready on http://${shownHost}:${config.port}`);
    console.log(`Environment: ${config.env}`);
    console.log(`Static site: ${config.clientDist}`);
    console.log(`Uploads: ${config.uploadsDir}`);
    console.log(`Campus verification required: ${config.requireCollegeVerification}`);
    console.log(`Allowed client origins: ${config.clientOrigins.join(", ")}`);
  });

  server.on("error", (error) => {
    console.error(`[http] cannot listen on ${config.host}:${config.port} - ${error.message}`);
    process.exit(1);
  });

  const shutdown = async (signal) => {
    console.log(`[${signal}] shutting down`);
    io.close();
    server.close(() => process.exit(0));
    setTimeout(() => process.exit(0), 5000);
  };
  process.on("SIGINT", () => shutdown("SIGINT"));
  process.on("SIGTERM", () => shutdown("SIGTERM"));
}

main().catch((error) => {
  console.error("Failed to start server:", error.message);
  process.exit(1);
});
