import { useEffect, useState } from "react";
import { Navigate } from "react-router-dom";
import { motion } from "framer-motion";
import { Shell } from "@/components/shell";
import { Button } from "@/components/ui/button";
import { MotionSwitch } from "@/components/ui/motion-switch";
import { PageFade } from "@/components/ui/motion";
import { useApp } from "@/lib/app-context";
import { api } from "@/lib/api";
import type { Profile } from "@/lib/types";
import { fmtDateRange, money } from "@/lib/utils";
import { useToast } from "@/components/ui/toast";
import { cn } from "@/lib/utils";

export function ProfilePage() {
  const { user, profile, setProfile, refreshMe } = useApp();
  const { toast } = useToast();
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState<Partial<Profile> | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!profile) {
      api.getProfile().then(setProfile).catch(() => {});
    }
  }, [profile, setProfile]);

  if (!user) return <Navigate to="/login" replace />;
  if (!user.has_profile) return <Navigate to="/onboarding" replace />;

  const p = profile;
  if (!p) {
    return (
      <Shell active="profile">
        <PageFade className="grid place-items-center py-24">Loading your profile…</PageFade>
      </Shell>
    );
  }

  async function save() {
    if (!draft) return;
    setBusy(true);
    try {
      const updated = await api.updateProfile(draft);
      setProfile(updated);
      setEditing(false);
      toast("Saved.", "ok");
      await refreshMe();
    } catch (ex) {
      toast((ex as Error).message, "err");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Shell active="profile">
      <PageFade className="mx-auto max-w-2xl px-4 py-10 pb-28">
        <div className="mb-6 flex items-end justify-between gap-3">
          <div>
            <h1 className="t-title2">Your profile</h1>
            <p className="mt-1 text-[var(--text-2)]">This is what other interns see when they swipe on you.</p>
          </div>
          <Button
            variant={editing ? "secondary" : "primary"}
            size="sm"
            onClick={() => {
              if (editing) setEditing(false);
              else {
                setDraft({ ...p });
                setEditing(true);
              }
            }}
          >
            {editing ? "Cancel" : "Edit"}
          </Button>
        </div>

        <motion.div layout className="space-y-4 rounded-[20px] bg-[var(--surface)] p-6 shadow-[var(--shadow-card)]">
          <div className="flex flex-wrap items-center gap-2">
            <span
              className={cn(
                "rounded-full px-2.5 py-1 text-xs font-bold",
                user.is_verified
                  ? "bg-[color-mix(in_srgb,var(--green)_14%,transparent)] text-[var(--green)]"
                  : "bg-[var(--surface-2)] text-[var(--text-2)]",
              )}
            >
              {user.is_verified ? "Verified" : "Not verified yet"}
            </span>
          </div>

          {!editing ? (
            <>
              <h2 className="t-title3">{p.name}</h2>
              <p className="text-[var(--text-2)]">
                {p.company}
                {p.school ? ` · ${p.school}` : ""}
              </p>
              {p.bio && <p>{p.bio}</p>}
              <div className="divide-y divide-[var(--separator)] text-sm">
                {[
                  ["City", p.internship_city],
                  ["Dates", fmtDateRange(p.start_date, p.end_date)],
                  ["Budget", `${money(p.budget_min)} to ${money(p.budget_max)}/mo`],
                  ["Cleanliness", String(p.cleanliness)],
                  ["Sleep", p.sleep_schedule.replace("_", " ").toLowerCase()],
                  ["Guests", p.guests_preference.toLowerCase()],
                  ["Smoking", p.smoking ? "Yes" : "No"],
                  ["Drinking", p.drinking.toLowerCase()],
                ].map(([k, v]) => (
                  <div key={k} className="flex justify-between gap-4 py-2.5">
                    <span className="text-[var(--text-3)]">{k}</span>
                    <span className="font-semibold capitalize">{v}</span>
                  </div>
                ))}
              </div>
            </>
          ) : (
            <div className="space-y-3">
              {(
                [
                  ["name", "Name"],
                  ["bio", "Bio"],
                  ["company", "Company"],
                  ["internship_city", "City"],
                ] as const
              ).map(([key, label]) => (
                <label key={key} className="block space-y-1">
                  <span className="text-sm font-semibold">{label}</span>
                  {key === "bio" ? (
                    <textarea
                      className="min-h-24 w-full rounded-[12px] bg-[var(--surface-2)] px-4 py-3 outline-none focus:shadow-[0_0_0_3px_color-mix(in_srgb,var(--accent)_25%,transparent)]"
                      value={(draft?.[key] as string) || ""}
                      onChange={(e) => setDraft((d) => ({ ...d, [key]: e.target.value }))}
                    />
                  ) : (
                    <input
                      className="h-11 w-full rounded-[12px] bg-[var(--surface-2)] px-4 outline-none focus:shadow-[0_0_0_3px_color-mix(in_srgb,var(--accent)_25%,transparent)]"
                      value={(draft?.[key] as string) || ""}
                      onChange={(e) => setDraft((d) => ({ ...d, [key]: e.target.value }))}
                    />
                  )}
                </label>
              ))}
              <div className="flex items-center justify-between py-2">
                <span className="font-semibold">I smoke</span>
                <MotionSwitch
                  checked={!!draft?.smoking}
                  onCheckedChange={(v) => setDraft((d) => ({ ...d, smoking: v }))}
                />
              </div>
              <Button onClick={save} disabled={busy} block>
                {busy ? "Saving…" : "Save changes"}
              </Button>
            </div>
          )}
        </motion.div>
      </PageFade>
    </Shell>
  );
}
