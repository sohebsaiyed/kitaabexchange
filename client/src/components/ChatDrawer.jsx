import { useEffect, useMemo, useRef, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { ArrowLeft, Send, ShieldCheck, X } from "lucide-react";
import Avatar from "./Avatar.jsx";
import { api, isDemo } from "../api/index.js";
import { closeChat, pushToast, setChatThread } from "../app/uiSlice.js";
import { selectUser } from "../app/authSlice.js";
import { useSocket } from "../hooks/useSocket.js";
import { QUICK_REPLIES } from "../lib/constants.js";
import { clockTime, dayLabel, inr } from "../lib/format.js";

export default function ChatDrawer() {
  const dispatch = useDispatch();
  const queryClient = useQueryClient();
  const user = useSelector(selectUser);
  const chat = useSelector((state) => state.ui.chat);
  const socketRef = useSocket();
  const [draft, setDraft] = useState("");
  const scrollRef = useRef(null);

  const openThread = useMutation({
    mutationFn: (bookId) => api.openChat(bookId),
    onSuccess: (data) => {
      dispatch(setChatThread(data.thread.id));
      queryClient.invalidateQueries({ queryKey: ["chats"] });
    },
    onError: (error) => {
      dispatch(pushToast({ title: "Could not open chat", body: error.message, tone: "error" }));
      dispatch(closeChat());
    }
  });

  useEffect(() => {
    if (chat.open && chat.bookId && !chat.threadId) openThread.mutate(chat.bookId);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [chat.open, chat.bookId, chat.threadId]);

  const threadQuery = useQuery({
    queryKey: ["chat", chat.threadId],
    queryFn: () => api.getChat(chat.threadId),
    enabled: Boolean(chat.threadId),
    refetchInterval: isDemo ? 2500 : false
  });

  useEffect(() => {
    const socket = socketRef.current;
    if (!socket || !chat.threadId) return undefined;
    socket.emit("thread:join", chat.threadId);
    return () => socket.emit("thread:leave", chat.threadId);
  }, [socketRef, chat.threadId, threadQuery.data?.thread?.id]);

  const send = useMutation({
    mutationFn: (text) => api.sendMessage(chat.threadId, text),
    onSuccess: () => {
      setDraft("");
      queryClient.invalidateQueries({ queryKey: ["chat", chat.threadId] });
      queryClient.invalidateQueries({ queryKey: ["chats"] });
    },
    onError: (error) => dispatch(pushToast({ title: "Message not sent", body: error.message, tone: "error" }))
  });

  const messages = threadQuery.data?.messages || [];
  const thread = threadQuery.data?.thread;

  useEffect(() => {
    if (scrollRef.current) scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
  }, [messages.length, chat.open]);

  const grouped = useMemo(() => {
    const groups = [];
    let lastLabel = "";
    messages.forEach((message) => {
      const label = dayLabel(message.createdAt);
      if (label !== lastLabel) {
        groups.push({ type: "day", label, id: `day-${message.id}` });
        lastLabel = label;
      }
      groups.push({ type: "message", message });
    });
    return groups;
  }, [messages]);

  if (!chat.open) return null;

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div className="absolute inset-0 bg-ink-950/35 backdrop-blur-[1px]" onClick={() => dispatch(closeChat())} />
      <aside className="relative flex h-full w-full max-w-md animate-slide-in flex-col bg-paper shadow-pop">
        <header className="border-b border-ink-100 px-4 py-3.5">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => dispatch(closeChat())}
              className="rounded-full p-1.5 text-ink-500 hover:bg-ink-50 sm:hidden"
              aria-label="Back"
            >
              <ArrowLeft size={17} />
            </button>
            {thread?.counterpart ? (
              <>
                <Avatar name={thread.counterpart.name} color={thread.counterpart.avatarColor} size="sm" />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[12.5px] font-medium text-ink-900">{thread.counterpart.name}</p>
                  <p className="flex items-center gap-1 text-[10px] text-ink-400">
                    <ShieldCheck size={10} className="text-sage-500" />
                    {thread.role === "buyer" ? "Seller" : "Buyer"} · campus verified
                  </p>
                </div>
              </>
            ) : (
              <div className="flex-1">
                <div className="h-3 w-32 rounded bg-ink-100" />
                <div className="mt-1.5 h-2 w-24 rounded bg-ink-50" />
              </div>
            )}
            <button
              type="button"
              onClick={() => dispatch(closeChat())}
              className="hidden rounded-full p-1.5 text-ink-400 hover:bg-ink-50 hover:text-ink-700 sm:block"
              aria-label="Close chat"
            >
              <X size={17} />
            </button>
          </div>

          {thread?.book ? (
            <Link
              to={`/books/${thread.book.id}`}
              onClick={() => dispatch(closeChat())}
              className="mt-3 flex items-center gap-3 rounded-xl border border-ink-100 bg-white px-3 py-2"
            >
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[11px] font-medium text-ink-800">{thread.book.title}</span>
                <span className="block text-[10px] text-ink-400">
                  {inr(thread.book.price)} · {thread.book.condition}
                </span>
              </span>
              <span className="text-[10px] font-medium text-ink-500">View book</span>
            </Link>
          ) : null}
        </header>

        <div ref={scrollRef} className="flex-1 space-y-1 overflow-y-auto px-4 py-4">
          {threadQuery.isLoading ? (
            <p className="py-10 text-center text-[11px] text-ink-400">Opening the conversation</p>
          ) : null}
          {!threadQuery.isLoading && messages.length === 0 ? (
            <div className="mx-auto mt-6 max-w-xs rounded-2xl border border-dashed border-ink-200 bg-white px-4 py-6 text-center">
              <p className="font-display text-[15px] text-ink-800">Start the conversation</p>
              <p className="mt-1 text-[11px] leading-relaxed text-ink-500">
                Ask if the book is still available, fix a pickup point, or negotiate the price.
              </p>
            </div>
          ) : null}

          {grouped.map((entry) =>
            entry.type === "day" ? (
              <div key={entry.id} className="py-3 text-center">
                <span className="text-[9.5px] font-medium uppercase tracking-[0.12em] text-ink-300">{entry.label}</span>
              </div>
            ) : (
              <div
                key={entry.message.id}
                className={`flex ${entry.message.mine ? "justify-end" : "justify-start"} py-0.5`}
              >
                <div
                  className={`max-w-[78%] rounded-2xl px-3.5 py-2 text-[12.5px] leading-relaxed ${
                    entry.message.mine
                      ? "rounded-br-md bg-ink-900 text-paper"
                      : "rounded-bl-md border border-ink-100 bg-white text-ink-800"
                  }`}
                >
                  <p className="whitespace-pre-wrap break-words">{entry.message.text}</p>
                  <p className={`mt-1 text-right text-[8.5px] ${entry.message.mine ? "text-paper/45" : "text-ink-300"}`}>
                    {clockTime(entry.message.createdAt)}
                  </p>
                </div>
              </div>
            )
          )}
        </div>

        <div className="border-t border-ink-100 bg-white px-3 pb-3 pt-2.5">
          <div className="kx-hide-scrollbar mb-2 flex gap-1.5 overflow-x-auto">
            {QUICK_REPLIES.map((reply) => (
              <button key={reply} type="button" onClick={() => setDraft(reply)} className="kx-chip">
                {reply}
              </button>
            ))}
          </div>
          <form
            className="flex items-end gap-2"
            onSubmit={(event) => {
              event.preventDefault();
              const text = draft.trim();
              if (!text || !chat.threadId) return;
              send.mutate(text);
            }}
          >
            <textarea
              rows={1}
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter" && !event.shiftKey) {
                  event.preventDefault();
                  const text = draft.trim();
                  if (text && chat.threadId) send.mutate(text);
                }
              }}
              placeholder="Write a message"
              className="kx-input max-h-28 min-h-[42px] flex-1 resize-none rounded-2xl py-2.5"
              aria-label="Message"
            />
            <button
              type="submit"
              disabled={!draft.trim() || send.isPending || !chat.threadId}
              className="kx-btn-primary h-[42px] w-[42px] shrink-0 !px-0"
              aria-label="Send message"
            >
              <Send size={15} />
            </button>
          </form>
          <p className="mt-1.5 text-center text-[9.5px] text-ink-300">
            {isDemo ? "Demo chat: replies are simulated in your browser" : "Live chat over Socket.IO"}
          </p>
        </div>
      </aside>
    </div>
  );
}
