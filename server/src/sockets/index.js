import { Server } from "socket.io";
import { ChatThread } from "../models/ChatThread.js";
import { verifyToken } from "../utils/token.js";
import { config } from "../config.js";

/**
 * Socket.IO wiring for the buyer/seller chat.
 * The socket carries live delivery and typing state; every message is still
 * persisted through the REST layer so a dropped connection never loses a chat.
 */
export function attachSockets(httpServer) {
  const io = new Server(httpServer, {
    cors: { origin: config.clientOrigins, credentials: true },
    path: "/socket.io"
  });

  io.use((socket, next) => {
    try {
      const token = socket.handshake.auth?.token || socket.handshake.query?.token;
      if (!token) return next(new Error("unauthorised"));
      const payload = verifyToken(token);
      socket.data.userId = payload.sub;
      next();
    } catch {
      next(new Error("unauthorised"));
    }
  });

  io.on("connection", (socket) => {
    const userId = socket.data.userId;
    socket.join(`user:${userId}`);

    socket.on("thread:join", async (threadId, ack) => {
      try {
        const thread = await ChatThread.findById(threadId);
        const member =
          thread && (String(thread.buyer) === String(userId) || String(thread.seller) === String(userId));
        if (!member) return ack && ack({ ok: false, error: "not a member" });
        socket.join(`thread:${threadId}`);
        ack && ack({ ok: true });
      } catch {
        ack && ack({ ok: false });
      }
    });

    socket.on("thread:leave", (threadId) => {
      socket.leave(`thread:${threadId}`);
    });

    socket.on("chat:typing", ({ threadId, name }) => {
      if (!threadId) return;
      socket.to(`thread:${threadId}`).emit("chat:typing", { threadId, name, userId });
    });
  });

  return io;
}
