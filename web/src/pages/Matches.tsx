import { useEffect, useRef, useState, type FormEvent } from "react";
import { Link, Navigate, useNavigate, useParams } from "react-router-dom";
import { AnimatePresence, LayoutGroup, motion } from "framer-motion";
import { ArrowLeft, Eye, Send } from "lucide-react";
import { Shell } from "@/components/shell";
import { Button } from "@/components/ui/button";
import { PageFade } from "@/components/ui/motion";
import { Avatar } from "@/components/ui/avatar";
import { useApp } from "@/lib/app-context";
import { api, Socket } from "@/lib/api";
import type { Message } from "@/lib/types";
import { cn, dayLabel, timeAgo } from "@/lib/utils";
import { useToast } from "@/components/ui/toast";

export function MatchesPage() {
  const { matchId } = useParams();
  const { user, matches, refreshMatches } = useApp();
  const { toast } = useToast();
  const [messages, setMessages] = useState<Message[]>([]);
  const [typing, setTyping] = useState(false);
  const [text, setText] = useState("");
  const scrollRef = useRef<HTMLDivElement>(null);
  const lastTyping = useRef(0);
  const nav = useNavigate();

  useEffect(() => {
    if (!user) return;
    refreshMatches().catch((ex) => toast((ex as Error).message, "err"));
  }, [user, refreshMatches, toast]);

  const active = matches.find((m) => m.id === matchId) || null;

  useEffect(() => {
    if (!matchId) {
      setMessages([]);
      return;
    }
    let cancelled = false;
    api
      .messages(matchId)
      .then((msgs) => {
        if (!cancelled) {
          setMessages(msgs);
          refreshMatches().catch(() => {});
        }
      })
      .catch((ex) => toast((ex as Error).message, "err"));
    return () => {
      cancelled = true;
    };
  }, [matchId, refreshMatches, toast]);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight });
  }, [messages, typing]);

  useEffect(() => {
    const onMsg = (evt: unknown) => {
      const msg = (evt as { message: Message }).message;
      if (msg.match_id === matchId) {
        setMessages((prev) => [...prev, msg]);
        api.messages(msg.match_id).catch(() => {});
      }
    };
    const onTyping = (evt: unknown) => {
      if ((evt as { match_id: string }).match_id === matchId) {
        setTyping(true);
        setTimeout(() => setTyping(false), 3000);
      }
    };
    const onRead = (evt: unknown) => {
      if ((evt as { match_id: string }).match_id === matchId) {
        setMessages((prev) =>
          prev.map((m) => (m.sender_id === user?.id && !m.read_at ? { ...m, read_at: new Date().toISOString() } : m)),
        );
      }
    };
    Socket.on("new_message", onMsg);
    Socket.on("typing", onTyping);
    Socket.on("read", onRead);
    return () => {
      Socket.off("new_message", onMsg);
      Socket.off("typing", onTyping);
      Socket.off("read", onRead);
    };
  }, [matchId, user?.id]);

  if (!user) return <Navigate to="/login" replace />;
  if (!user.is_verified) return <Navigate to="/pending" replace />;

  async function send(e?: FormEvent) {
    e?.preventDefault();
    if (!matchId || !text.trim()) return;
    const content = text.trim();
    setText("");
    try {
      const msg = await api.sendMessage(matchId, content);
      setMessages((prev) => [...prev, msg]);
      refreshMatches().catch(() => {});
    } catch (ex) {
      toast((ex as Error).message, "err");
      setText(content);
    }
  }

  return (
    <Shell active="matches">
      <PageFade className="mx-auto grid h-[calc(100dvh-64px)] max-w-[1024px] md:grid-cols-[340px_1fr]">
        <aside className={cn("border-r border-[var(--separator)] bg-[var(--surface)]/50 overflow-auto", matchId && "hidden md:block")}>
          <div className="p-4 t-title3">Chats</div>
          {matches.length === 0 ? (
            <div className="px-6 py-16 text-center">
              <h3 className="t-title3">No matches yet</h3>
              <p className="mt-2 text-sm text-[var(--text-2)]">Swipe right on someone who likes you back and they&apos;ll land here.</p>
              <Link to="/swipe" className="mt-5 inline-block">
                <Button>Go swipe</Button>
              </Link>
            </div>
          ) : (
            <LayoutGroup>
              <div className="space-y-1 px-2 pb-4">
                {matches.map((m) => {
                  const on = m.id === matchId;
                  return (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => nav(`/matches/${m.id}`)}
                      className="relative flex w-full items-center gap-3 rounded-2xl px-3 py-3 text-left"
                    >
                      {on && (
                        <motion.span
                          layoutId="chat-row"
                          className="absolute inset-0 rounded-[12px] bg-[var(--surface-2)]"
                          transition={{ type: "spring", stiffness: 400, damping: 32 }}
                        />
                      )}
                      <span className="relative z-10 flex w-full items-center gap-3">
                        <Avatar name={m.other_profile.name} size={48} />
                        <span className="min-w-0 flex-1">
                          <span className="flex items-center justify-between gap-2">
                            <span className="truncate font-semibold">{m.other_profile.name}</span>
                            <span className="text-xs text-[var(--text-3)]">
                              {timeAgo(m.last_message_at || m.created_at)}
                            </span>
                          </span>
                          <span className={cn("block truncate text-sm text-[var(--text-2)]", m.unread_count > 0 && "font-semibold text-[var(--text)]")}>
                            {m.last_message || "Say hey. You already know you vibe."}
                          </span>
                        </span>
                        {m.unread_count > 0 && <span className="h-2.5 w-2.5 rounded-full bg-[var(--accent)]" />}
                      </span>
                    </button>
                  );
                })}
              </div>
            </LayoutGroup>
          )}
        </aside>

        <section className={cn("flex min-h-0 flex-col", !matchId && "hidden md:flex")}>
          {!active ? (
            <div className="grid flex-1 place-items-center text-center text-[var(--text-2)]">
              <div>
                <div className="t-title3 text-[var(--text)]">Your conversations</div>
                <p className="mt-1 text-sm">Pick a match and start figuring out housing.</p>
              </div>
            </div>
          ) : (
            <>
              <div className="flex items-center gap-3 border-b border-[var(--separator)] px-4 py-3">
                <button className="md:hidden" onClick={() => nav("/matches")} aria-label="Back">
                  <ArrowLeft size={20} />
                </button>
                <Avatar name={active.other_profile.name} size={44} />
                <div className="min-w-0 flex-1">
                  <div className="truncate font-semibold">{active.other_profile.name}</div>
                  <div className="truncate text-xs text-[var(--text-3)]">
                    {active.other_profile.company} · {active.score}% fit
                  </div>
                </div>
                <button className="rounded-xl p-2 text-[var(--text-2)] hover:bg-[var(--surface-2)]" aria-label="View profile">
                  <Eye size={18} />
                </button>
              </div>

              <div ref={scrollRef} className="flex-1 space-y-2 overflow-auto px-4 py-4">
                {messages.length === 0 ? (
                  <div className="grid h-full place-items-center text-center">
                    <div>
                      <div className="t-title3">You matched. Now what?</div>
                      <p className="mt-1 text-sm text-[var(--text-2)]">Say hey. You already know you vibe.</p>
                    </div>
                  </div>
                ) : (
                  <>
                    {messages.map((msg, i) => {
                      const prev = messages[i - 1];
                      const showDay = !prev || dayLabel(prev.created_at) !== dayLabel(msg.created_at);
                      const mine = msg.sender_id === user.id;
                      return (
                        <div key={msg.id}>
                          {showDay && (
                            <div className="my-3 text-center text-xs font-semibold text-[var(--text-3)]">{dayLabel(msg.created_at)}</div>
                          )}
                          <motion.div
                            layout
                            initial={{ opacity: 0, y: 8 }}
                            animate={{ opacity: 1, y: 0 }}
                            className={cn(
                              "max-w-[75%] rounded-2xl px-3.5 py-2 text-[15px]",
                              mine
                                ? "ml-auto bg-[var(--accent)] text-white rounded-br-md"
                                : "mr-auto bg-[var(--surface-2)] rounded-bl-md",
                            )}
                          >
                            {msg.content}
                          </motion.div>
                        </div>
                      );
                    })}
                    {(() => {
                      const lastMine = [...messages].reverse().find((m) => m.sender_id === user.id);
                      if (!lastMine) return null;
                      return (
                        <div className="text-right text-[11px] text-[var(--text-3)]">
                          {lastMine.read_at ? "Read" : "Delivered"}
                        </div>
                      );
                    })()}
                  </>
                )}
                <AnimatePresence>
                  {typing && (
                    <motion.div
                      initial={{ opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0 }}
                      className="mr-auto flex w-fit gap-1 rounded-[12px] bg-[var(--surface-2)] px-3 py-2.5"
                    >
                      {[0, 1, 2].map((i) => (
                        <motion.i
                          key={i}
                          className="block h-1.5 w-1.5 rounded-full bg-[var(--text-3)]"
                          animate={{ y: [0, -3, 0] }}
                          transition={{ duration: 0.6, repeat: Infinity, delay: i * 0.15 }}
                        />
                      ))}
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              <form onSubmit={send} className="flex items-center gap-2 border-t border-[var(--separator)] p-3">
                <input
                  className="h-12 flex-1 rounded-[12px] bg-[var(--surface-2)] px-4 outline-none focus:shadow-[0_0_0_3px_color-mix(in_srgb,var(--accent)_25%,transparent)]"
                  placeholder={`Message ${active.other_profile.name.split(" ")[0]}…`}
                  value={text}
                  maxLength={2000}
                  onChange={(e) => {
                    setText(e.target.value);
                    const now = Date.now();
                    if (now - lastTyping.current > 1500) {
                      lastTyping.current = now;
                      Socket.send({ type: "typing", match_id: matchId, to_user_id: active.other_profile.user_id });
                    }
                  }}
                />
                <Button type="submit" disabled={!text.trim()} className="!px-3" aria-label="Send">
                  <Send size={18} />
                </Button>
              </form>
            </>
          )}
        </section>
      </PageFade>
    </Shell>
  );
}
