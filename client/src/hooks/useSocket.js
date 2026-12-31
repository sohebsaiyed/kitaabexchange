import { useEffect, useRef } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useSelector } from "react-redux";
import { io } from "socket.io-client";
import { isDemo } from "../api/index.js";

/**
 * Keeps one Socket.IO connection per signed in session.
 * The returned ref exposes the live socket so a chat can join its thread room.
 */
export function useSocket() {
  const token = useSelector((state) => state.auth.token);
  const queryClient = useQueryClient();
  const socketRef = useRef(null);

  useEffect(() => {
    if (isDemo || !token) return undefined;
    const socket = io(import.meta.env.VITE_SOCKET_URL || window.location.origin, {
      auth: { token },
      transports: ["websocket", "polling"]
    });
    socketRef.current = socket;

    socket.on("chat:message", ({ threadId }) => {
      queryClient.invalidateQueries({ queryKey: ["chat", threadId] });
      queryClient.invalidateQueries({ queryKey: ["chats"] });
    });
    socket.on("chat:notify", () => {
      queryClient.invalidateQueries({ queryKey: ["chats"] });
    });

    return () => {
      socket.disconnect();
      socketRef.current = null;
    };
  }, [token, queryClient]);

  return socketRef;
}
