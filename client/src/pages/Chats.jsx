import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, MessageCircle, Send, ShieldCheck } from "lucide-react";
import Avatar from "../components/Avatar.jsx";
import EmptyState from "../components/EmptyState.jsx";
import { api, isDemo } from "../api/index.js";
import { useSocket } from "../hooks/useSocket.js";
import { pushToast } from "../app/uiSlice.js";
import { selectUser } from "../app/authSlice.js";
import { QUICK_REPLIES } from "../lib/constants.js";
import { clockTime, dayLabel, inr, timeAgo } from "../lib/format.js";

export default function Chats() {
  const dispatch = useDispatch();
  const queryClient = useQueryClient();
  const user = useSelector(selectUser);
  const socketRef = useSocket();
  const [activeId, setActiveId] = useState(null);
  const [draft, setDraft] = useState("");
  const scrollRef = useRef(null);

  const threads = useQuery({ queryKey: ["chats"], queryFn: api.listChats, refetchInterval: isDemo ? 4000 : false });

  const threadQuery = useQuery({
    queryKey: ["chat", activeId],
    queryFn: () => api.getChat(activeId),
    enabled: Boolean(activeId),
    refetchInterval: isDemo ? 2500 : false
  });

  useEffect(() => {
    const socket = socketRef.current;
    if (!socket || !activeId) return undefined;
    socket.emit("thread:join", activeId);
    return () => socket.emit("thread:leave", activeId);
  }, [socketRef, activeId]);

  useEffect(() => {
    if (scrollRef.current) scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
  }, [threadQuery.data?.messages?.length, activeId]);

  const send = useMutation({
    mutationFn: (text) => api.sendMessage(activeId, text),
    onSuccess: () => {
      setDraft("");
      queryClient.invalidateQueries({ queryKey: ["chat", activeId] });
      queryClient.invalidateQueries({ queryKey: ["chats"] });
    },
    onError: (error) => dispatch(pushToast({ title: "Message not sent", body: error.message, tone: "error" }))
  });

  const items = threads.data?.items || [];
  const messages = threadQuery.data?.messages || [];
  const active = items.find((thread) => thread.id === activeId) || threadQuery.data?.thread;

  const sendText = (text) => {
    if (!text.trim() || !activeId) return;
    send.mutate(text.trim());
  };

  return (
    <div className="kx-shell pt-4">
      <header>
        <p className="kx-eyebrow">Messages</p>
        <h1 className="kx-page-title mt-1.5">My chats</h1>
        <p className="mt-1.5 text-[12.5px] text-ink-500">Talk to buyers and sellers, fix a price and a pickup point.</p>
      </header>

      <div className="mt-6 grid grid-cols-[minmax(0,1fr)] overflow-hidden rounded-panel bg-white shadow-card lg:grid-cols-[300px_minmax(0,1fr)]">
        <div className={`border-ink-100 lg:border-r ${activeId ? "hidden lg:block" : "block"}`}>
          <div className="border-b border-ink-100 px-5 py-3.5">
            <p className="kx-eyebrow">
              {items.length} conversation{items.length === 1 ? "" : "s"}
            </p>
          </div>
          <div className="max-h-[600px] overflow-y-auto">
            {threads.isLoading ? (
              <div className="space-y-3 p-4">
                {Array.from({ length: 3 }).map((_, index) => (
                  <div key={index} className="kx-skeleton h-14 w-full" />
                ))}
              </div>
            ) : items.length ? (
              items.map((thread) => (
                <button
                  key={thread.id}
                  type="button"
                  onClick={() => setActiveId(thread.id)}
                  className={`flex w-full items-start gap-3 border-b border-ink-50 px-5 py-3.5 text-left transition hover:bg-shell ${
                    activeId === thread.id ? "bg-shell" : ""
                  }`}
                >
                  <Avatar name={thread.counterpart?.name} color={thread.counterpart?.avatarColor} size="sm" />
                  <span className="min-w-0 flex-1">
                    <span className="flex items-center justify-between gap-2">
                      <span className="truncate text-[12px] font-medium text-ink-900">{thread.counterpart?.name}</span>
                      <span className="shrink-0 text-[9.5px] text-ink-400">{timeAgo(thread.lastMessageAt)}</span>
                    </span>
                    <span className="mt-0.5 block truncate text-[11px] text-ink-500">
                      {thread.lastMessage || thread.book?.title}
                    </span>
                    <span className="mt-0.5 block truncate text-[10px] text-ink-300">{thread.book?.title}</span>
                  </span>
                  {thread.unread ? <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-coral-500" /> : null}
                </button>
              ))
            ) : (
              <div className="p-4">
                <EmptyState
                  icon={MessageCircle}
                  title="No chats yet"
                  description="Open any book and tap chat to start talking to the seller."
                  action={
                    <Link to="/books" className="kx-btn-primary">
                      Browse books
                    </Link>
                  }
                />
              </div>
            )}
          </div>
        </div>

        <div className={`flex min-h-[520px] flex-col ${activeId ? "block" : "hidden lg:flex"}`}>
          {active ? (
            <>
              <div className="flex items-center gap-3 border-b border-ink-100 px-5 py-3.5">
                <button
                  type="button"
                  onClick={() => setActiveId(null)}
                  className="rounded-full p-1 text-ink-500 hover:bg-ink-50 lg:hidden"
                  aria-label="Back to chats"
                >
                  <ArrowLeft size={16} />
                </button>
                <Avatar name={active.counterpart?.name} color={active.counterpart?.avatarColor} size="sm" />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[12.5px] font-medium text-ink-900">{active.counterpart?.name}</p>
                  <p className="flex items-center gap-1 text-[10px] text-ink-400">
                    <ShieldCheck size={10} className="text-sage-500" />
                    {active.role === "buyer" ? "Seller" : "Buyer"} · {active.counterpart?.branch}
                  </p>
                </div>
                {active.book ? (
                  <Link
                    to={`/books/${active.book.id}`}
                    className="hidden rounded-full border border-ink-200 px-3 py-1.5 text-[10.5px] font-medium text-ink-600 transition hover:border-ink-900 hover:text-ink-900 sm:block"
                  >
                    {inr(active.book.price)} · View book
                  </Link>
                ) : null}
              </div>

              <div ref={scrollRef} className="flex-1 space-y-1 overflow-y-auto bg-shell px-5 py-4">
                {messages.map((message, index) => {
                  const showDay =
                    index === 0 || dayLabel(message.createdAt) !== dayLabel(messages[index - 1].createdAt);
                  return (
                    <div key={message.id}>
                      {showDay ? (
                        <div className="py-3 text-center">
                          <span className="text-[9.5px] font-medium uppercase tracking-[0.12em] text-ink-300">
                            {dayLabel(message.createdAt)}
                          </span>
                        </div>
                      ) : null}
                      <div className={`flex ${message.mine ? "justify-end" : "justify-start"} py-0.5`}>
                        <div
                          className={`max-w-[76%] rounded-2xl px-3.5 py-2 text-[12.5px] leading-relaxed ${
                            message.mine
                              ? "rounded-br-md bg-ink-900 text-paper"
                              : "rounded-bl-md border border-ink-100 bg-white text-ink-800"
                          }`}
                        >
                          <p className="whitespace-pre-wrap break-words">{message.text}</p>
                          <p
                            className={`mt-1 text-right text-[8.5px] ${
                              message.mine ? "text-paper/45" : "text-ink-300"
                            }`}
                          >
                            {clockTime(message.createdAt)}
                          </p>
                        </div>
                      </div>
                    </div>
                  );
                })}
                {!messages.length && !threadQuery.isLoading ? (
                  <p className="py-10 text-center text-[11px] text-ink-400">
                    Say hello and ask if the book is still available.
                  </p>
                ) : null}
              </div>

              <div className="border-t border-ink-100 px-4 pb-4 pt-3">
                <div className="kx-hide-scrollbar mb-2 flex gap-1.5 overflow-x-auto">
                  {QUICK_REPLIES.map((reply) => (
                    <button
                      key={reply}
                      type="button"
                      onClick={() => setDraft(reply)}
                      className="kx-chip"
                    >
                      {reply}
                    </button>
                  ))}
                </div>
                <form
                  className="flex items-end gap-2"
                  onSubmit={(event) => {
                    event.preventDefault();
                    sendText(draft);
                  }}
                >
                  <textarea
                    rows={1}
                    value={draft}
                    onChange={(event) => setDraft(event.target.value)}
                    onKeyDown={(event) => {
                      if (event.key === "Enter" && !event.shiftKey) {
                        event.preventDefault();
                        sendText(draft);
                      }
                    }}
                    placeholder={`Message ${active.counterpart?.name || "the other student"}`}
                    className="kx-input max-h-28 min-h-[42px] flex-1 resize-none rounded-2xl py-2.5"
                    aria-label="Message"
                  />
                  <button
                    type="submit"
                    disabled={!draft.trim() || send.isPending}
                    className="kx-btn-primary h-[42px] w-[42px] shrink-0 !px-0"
                    aria-label="Send"
                  >
                    <Send size={15} />
                  </button>
                </form>
                <p className="mt-1.5 text-center text-[9.5px] text-ink-300">
                  {isDemo ? "Demo chat: replies are simulated" : `Signed in as ${user?.name}`}
                </p>
              </div>
            </>
          ) : (
            <div className="flex flex-1 items-center justify-center p-8 text-center">
              <div>
                <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-sand text-ink-300">
                  <MessageCircle size={20} />
                </span>
                <p className="mt-3 font-display text-[16px] text-ink-800">Pick a conversation</p>
                <p className="mt-1 text-[11px] text-ink-400">Your chats with buyers and sellers appear on the left.</p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
