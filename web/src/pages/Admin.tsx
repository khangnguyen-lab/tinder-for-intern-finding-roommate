import { useEffect, useState } from "react";
import { Navigate } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import { Shell } from "@/components/shell";
import { Button } from "@/components/ui/button";
import { AnimatedTabs } from "@/components/ui/animated-tabs";
import { PageFade, Stagger, StaggerItem } from "@/components/ui/motion";
import { Avatar } from "@/components/ui/avatar";
import { useApp } from "@/lib/app-context";
import { api } from "@/lib/api";
import type { AdminDoc, AdminStats } from "@/lib/types";
import { timeAgo } from "@/lib/utils";
import { useToast } from "@/components/ui/toast";

export function AdminPage() {
  const { user } = useApp();
  const { toast } = useToast();
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [filter, setFilter] = useState("PENDING");
  const [docs, setDocs] = useState<AdminDoc[]>([]);
  const [rejectId, setRejectId] = useState<string | null>(null);
  const [note, setNote] = useState("");

  async function loadStats() {
    try {
      setStats(await api.adminStats());
    } catch (ex) {
      toast((ex as Error).message, "err");
    }
  }

  async function loadQueue(status: string) {
    try {
      setDocs(await api.adminDocuments(status));
    } catch (ex) {
      toast((ex as Error).message, "err");
    }
  }

  useEffect(() => {
    if (!user?.is_admin) return;
    loadStats();
    loadQueue(filter);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user, filter]);

  if (!user) return <Navigate to="/login" replace />;
  if (!user.is_admin) return <Navigate to="/swipe" replace />;

  const statItems = stats
    ? [
        ["Interns", stats.total_users],
        ["Verified", stats.verified_users],
        ["Pending docs", stats.pending_documents],
        ["Matches", stats.total_matches],
        ["Messages", stats.total_messages],
        ["Swipes", stats.total_swipes],
      ]
    : [];

  return (
    <Shell active="admin">
      <PageFade className="mx-auto max-w-5xl px-4 py-10">
        <h1 className="t-title2">Admin</h1>
        <p className="mt-1 text-[var(--text-2)]">Verification queue and live platform vibes.</p>

        <Stagger className="mt-6 grid grid-cols-2 gap-3 md:grid-cols-3">
          {(statItems.length
            ? statItems
            : Array.from({ length: 6 }, (_, i) => [`…`, "···"] as [string, string | number])
          ).map(([label, n], i) => (
            <StaggerItem key={`${label}-${i}`}>
              <motion.div layout className="apple-card p-4">
                <div className="t-caption">{label}</div>
                <div className="tnum mt-2 text-[32px] font-bold tracking-[-0.022em]">{typeof n === "number" ? n.toLocaleString() : n}</div>
              </motion.div>
            </StaggerItem>
          ))}
        </Stagger>

        <div className="mt-8 rounded-[20px] bg-[var(--surface)] p-5 shadow-[var(--shadow-card)]">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <h2 className="t-title3">Verification queue</h2>
            <AnimatedTabs
              layoutId="admin-tabs"
              value={filter}
              onChange={setFilter}
              tabs={[
                { id: "PENDING", label: "Pending" },
                { id: "APPROVED", label: "Approved" },
                { id: "REJECTED", label: "Rejected" },
              ]}
            />
          </div>

          {docs.length === 0 ? (
            <div className="py-12 text-center text-[var(--text-2)]">
              <div className="t-title3 text-[var(--text)]">Queue&apos;s clear.</div>
              <p className="mt-1 text-sm">No {filter.toLowerCase()} documents right now.</p>
            </div>
          ) : (
            <div className="space-y-2">
              <AnimatePresence initial={false}>
                {docs.map((d) => {
                  const name = d.user_name || d.user_email;
                  return (
                    <motion.div
                      layout
                      key={d.id}
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, height: 0 }}
                      className="flex flex-wrap items-center gap-3 rounded-2xl bg-[var(--bg-alt)] p-3"
                    >
                      <Avatar name={name} size={42} />
                      <div className="min-w-0 flex-1">
                        <div className="font-semibold">{name}</div>
                        <div className="truncate text-xs text-[var(--text-3)]">
                          {d.user_email} · {d.file_name} · {(d.file_size / 1024).toFixed(0)} KB · {timeAgo(d.created_at)}
                        </div>
                        {d.admin_note && <div className="text-xs text-[var(--text-2)]">Note: {d.admin_note}</div>}
                      </div>
                      <div className="flex flex-wrap gap-2">
                        <a href={d.file_url} target="_blank" rel="noreferrer">
                          <Button size="sm" variant="quiet">
                            View
                          </Button>
                        </a>
                        {d.status === "PENDING" ? (
                          <>
                            <Button
                              size="sm"
                              className="!bg-[var(--green)]"
                              onClick={async () => {
                                try {
                                  await api.adminVerify(d.id, true, null);
                                  toast("Approved.", "ok");
                                  setDocs((prev) => prev.filter((x) => x.id !== d.id));
                                  loadStats();
                                } catch (ex) {
                                  toast((ex as Error).message, "err");
                                }
                              }}
                            >
                              Approve
                            </Button>
                            <Button size="sm" variant="danger" onClick={() => setRejectId(d.id)}>
                              Reject
                            </Button>
                          </>
                        ) : (
                          <span className="rounded-full bg-[var(--surface)] px-2.5 py-1 text-xs font-bold capitalize">
                            {d.status.toLowerCase()}
                          </span>
                        )}
                      </div>
                    </motion.div>
                  );
                })}
              </AnimatePresence>
            </div>
          )}
        </div>
      </PageFade>

      <AnimatePresence>
        {rejectId && (
          <motion.div
            className="fixed inset-0 z-50 grid place-items-center bg-black/45 p-4 backdrop-blur-sm"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setRejectId(null)}
          >
            <motion.div
              initial={{ scale: 0.94, y: 12 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.96, opacity: 0 }}
              className="w-full max-w-md rounded-[18px] bg-[var(--surface)] p-6 shadow-[var(--shadow-pop)]"
              onClick={(e) => e.stopPropagation()}
            >
              <h3 className="t-title3">Reject this document?</h3>
              <p className="mt-1 text-sm text-[var(--text-2)]">The intern sees your note and can upload a new letter.</p>
              <textarea
                className="mt-4 min-h-24 w-full rounded-[12px] bg-[var(--surface-2)] px-4 py-3 outline-none focus:shadow-[0_0_0_3px_color-mix(in_srgb,var(--accent)_25%,transparent)]"
                placeholder="e.g. Letter is cropped. Upload the full page."
                value={note}
                onChange={(e) => setNote(e.target.value)}
              />
              <div className="mt-4 flex justify-end gap-2">
                <Button variant="secondary" size="sm" onClick={() => setRejectId(null)}>
                  Cancel
                </Button>
                <Button
                  size="sm"
                  variant="danger"
                  onClick={async () => {
                    try {
                      await api.adminVerify(rejectId, false, note.trim() || null);
                      toast("Rejected. They can resubmit.", "ok");
                      setDocs((prev) => prev.filter((x) => x.id !== rejectId));
                      setRejectId(null);
                      setNote("");
                      loadStats();
                    } catch (ex) {
                      toast((ex as Error).message, "err");
                    }
                  }}
                >
                  Reject
                </Button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </Shell>
  );
}
