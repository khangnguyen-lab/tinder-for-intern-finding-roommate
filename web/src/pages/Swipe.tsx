import { useCallback, useEffect, useState, type ReactNode } from "react";
import {
  AnimatePresence,
  motion,
  useMotionValue,
  useTransform,
  type PanInfo,
} from "framer-motion";
import {
  Briefcase,
  Calendar,
  Check,
  ChevronDown,
  Flame,
  GraduationCap,
  Heart,
  MapPin,
  Moon,
  RotateCcw,
  Sparkles,
  Star,
  Wallet,
  X,
  Zap,
} from "lucide-react";
import { Navigate, Link } from "react-router-dom";
import { Shell } from "@/components/shell";
import { Button } from "@/components/ui/button";
import { PageFade } from "@/components/ui/motion";
import { Avatar, ScoreRing } from "@/components/ui/avatar";
import { useApp } from "@/lib/app-context";
import { api } from "@/lib/api";
import type { Candidate, Profile } from "@/lib/types";
import { cn, fmtDateRange, gradientFor, initials, money } from "@/lib/utils";
import { useToast } from "@/components/ui/toast";

type SwipeKind = "like" | "nope" | "super";

const CLEAN = ["", "Relaxed", "Casual", "Average", "Tidy", "Spotless"];
const SLEEP = { EARLY_BIRD: "Early bird", FLEXIBLE: "Flexible", NIGHT_OWL: "Night owl" } as const;
const GUESTS = { OFTEN: "Often", RARELY: "Rarely", NEVER: "Never" } as const;

function introFor(p: Profile) {
  const first = p.name.split(" ")[0];
  if (p.bio?.trim()) return p.bio.trim();
  const sleep = SLEEP[p.sleep_schedule].toLowerCase();
  const clean = (CLEAN[p.cleanliness] || "pretty chill").toLowerCase();
  const guests = GUESTS[p.guests_preference].toLowerCase();
  return `Hey, I'm ${first}. Heading to ${p.internship_city} for my ${p.company} internship ${fmtDateRange(p.start_date, p.end_date)}. Looking for someone easy to live with. I'm a ${sleep}, keep things ${clean}, and guests are ${guests}. Budget's around ${money(p.budget_min)}-${money(p.budget_max)}/mo. Down to apartment hunt together.`;
}

function promptsFor(p: Profile, reasons: string[]) {
  const first = p.name.split(" ")[0];
  return [
    {
      q: "The key to a good roommate summer is",
      a:
        p.bio?.trim() ||
        `Someone who gets internship life. ${first} is at ${p.company} in ${p.internship_city}.`,
    },
    {
      q: "My place vibe",
      a: `${CLEAN[p.cleanliness] || "Average"} cleanliness · ${SLEEP[p.sleep_schedule]} · guests ${GUESTS[p.guests_preference].toLowerCase()}`,
    },
    {
      q: "Why we'd actually work",
      a: reasons.length
        ? reasons.slice(0, 3).join(". ") + "."
        : `Same city, overlapping dates, budgets that can share a lease.`,
    },
    {
      q: "Choose our first hang",
      options: ["Coffee near the office", "Apartment tour Saturday", "Grocery run + cook", "Just vibe on the couch"],
    },
  ] as const;
}

export function SwipePage() {
  const { user, profile, refreshMatches } = useApp();
  const { toast } = useToast();
  const [candidates, setCandidates] = useState<Candidate[] | null>(null);
  const [matchPop, setMatchPop] = useState<{ profile: Profile; matchId: string } | null>(null);
  const [history, setHistory] = useState<Candidate[]>([]);
  const [photoIdx, setPhotoIdx] = useState(0);
  const [deep, setDeep] = useState(false);

  useEffect(() => {
    if (!user?.is_verified) return;
    api
      .candidates()
      .then(setCandidates)
      .catch((ex) => {
        if ((ex as { status?: number }).status === 400) return;
        if ((ex as { status?: number }).status === 403) return;
        toast((ex as Error).message, "err");
        setCandidates([]);
      });
  }, [user, toast]);

  const list = candidates || [];
  const top = list[0] || null;

  useEffect(() => {
    setPhotoIdx(0);
    setDeep(false);
    window.scrollTo({ top: 0 });
  }, [top?.profile.user_id]);

  useEffect(() => {
    const onScroll = () => setDeep(window.scrollY > 80);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const onSwipe = useCallback(
    async (cand: Candidate, kind: SwipeKind) => {
      const liked = kind === "like" || kind === "super";
      setHistory((h) => [cand, ...h]);
      setCandidates((prev) => (prev || []).slice(1));
      setPhotoIdx(0);
      setDeep(false);
      window.scrollTo({ top: 0, behavior: "smooth" });
      try {
        const res = await api.swipe(cand.profile.user_id, liked);
        if (res.matched && res.matched_profile && res.match_id) {
          setMatchPop({ profile: res.matched_profile, matchId: res.match_id });
          refreshMatches().catch(() => {});
        }
      } catch (ex) {
        if ((ex as { status?: number }).status !== 409) toast((ex as Error).message, "err");
      }
    },
    [refreshMatches, toast],
  );

  const rewind = () => {
    setHistory((h) => {
      if (!h.length) return h;
      const [last, ...rest] = h;
      setCandidates((prev) => [last, ...(prev || [])]);
      return rest;
    });
  };

  if (!user) return <Navigate to="/login" replace />;
  if (!user.is_verified) return <Navigate to="/pending" replace />;

  return (
    <Shell active="swipe">
      <PageFade className="bg-[var(--bg)] pb-32">
        {candidates === null ? (
          <div className="grid min-h-[70vh] place-items-center">
            <motion.div
              className="h-8 w-8 rounded-full border-2 border-[var(--accent)] border-t-transparent"
              animate={{ rotate: 360 }}
              transition={{ duration: 0.8, repeat: Infinity, ease: "linear" }}
            />
          </div>
        ) : list.length === 0 ? (
          <div className="mx-auto flex min-h-[60vh] max-w-lg flex-col items-center justify-center px-6 text-center">
            <h2 className="t-title1">You&apos;ve seen everyone for now.</h2>
            <p className="mt-3 text-[19px] text-[var(--text-2)]">
              No more verified interns in {profile?.internship_city || "your city"} with matching dates.
            </p>
            <Link to="/matches" className="mt-8">
              <Button size="lg">Open your chats</Button>
            </Link>
          </div>
        ) : (
          <>
            {/* Sticky deep-profile header */}
            <AnimatePresence>
              {deep && top && (
                <motion.header
                  initial={{ y: -20, opacity: 0 }}
                  animate={{ y: 0, opacity: 1 }}
                  exit={{ y: -12, opacity: 0 }}
                  transition={{ duration: 0.25, ease: [0.4, 0, 0.2, 1] }}
                  className="apple-glass fixed inset-x-0 top-[52px] z-30 border-b border-[var(--separator)]"
                >
                  <div className="mx-auto flex h-12 max-w-[980px] items-center gap-3 px-5 sm:px-8">
                    <button
                      type="button"
                      className="text-[15px] font-semibold text-[var(--accent)]"
                      onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
                    >
                      Back
                    </button>
                    <div className="min-w-0 flex-1 text-center">
                      <div className="truncate text-[17px] font-semibold">{top.profile.name}</div>
                    </div>
                    <span className="tnum text-[13px] font-semibold text-[var(--accent)]">{top.score}%</span>
                  </div>
                </motion.header>
              )}
            </AnimatePresence>

            {/* Hero deck — full viewport band */}
            <section className="relative min-h-[calc(100dvh-52px)] bg-[var(--bg-alt)] px-4 pb-10 pt-6 sm:px-8 lg:px-12">
              <div className="mx-auto grid max-w-[1100px] items-center gap-8 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)] lg:gap-14 lg:pt-4">
                {/* Card column */}
                <div className="relative mx-auto w-full max-w-[520px] lg:mx-0 lg:max-w-none">
                  <div className="relative aspect-[3/4] w-full max-h-[min(72vh,680px)]">
                    <AnimatePresence initial={false}>
                      {list
                        .slice(0, 2)
                        .map((c, i) => (
                          <DeckCard
                            key={c.profile.user_id}
                            candidate={c}
                            index={i}
                            active={i === 0}
                            photoIdx={i === 0 ? photoIdx : 0}
                            onPhotoChange={i === 0 ? setPhotoIdx : undefined}
                            onSwipe={(kind) => onSwipe(c, kind)}
                          />
                        ))
                        .reverse()}
                    </AnimatePresence>
                  </div>

                  <div className="mt-6 flex items-center justify-center gap-3 sm:gap-4">
                    <RoundAction size={44} color="#f3b007" disabled={!history.length} onClick={rewind} aria-label="Rewind">
                      <RotateCcw size={18} strokeWidth={2.4} />
                    </RoundAction>
                    <RoundAction size={60} color="#ff4458" onClick={() => top && onSwipe(top, "nope")} aria-label="Nope">
                      <X size={30} strokeWidth={2.6} />
                    </RoundAction>
                    <RoundAction size={44} color="#1a9fff" onClick={() => top && onSwipe(top, "super")} aria-label="Super like">
                      <Star size={18} fill="currentColor" strokeWidth={0} />
                    </RoundAction>
                    <RoundAction size={60} color="#2dd36f" onClick={() => top && onSwipe(top, "like")} aria-label="Like">
                      <Heart size={28} fill="currentColor" strokeWidth={0} />
                    </RoundAction>
                    <RoundAction size={44} color="#a020f0" onClick={() => top && onSwipe(top, "super")} aria-label="Boost">
                      <Zap size={18} fill="currentColor" strokeWidth={0} />
                    </RoundAction>
                  </div>
                </div>

                {/* Side panel — desktop intro */}
                {top && (
                  <div className="hidden lg:block">
                    <h1 className="t-title1">{top.profile.name}</h1>
                    <p className="mt-5 max-w-md font-serif text-[22px] leading-snug tracking-[-0.02em] text-[var(--text)]">
                      {introFor(top.profile)}
                    </p>
                    <div className="mt-8 flex items-center gap-3">
                      <div className="rounded-full bg-[var(--surface)] p-1 shadow-[var(--shadow-card)]">
                        <ScoreRing score={top.score} size={56} />
                      </div>
                      <div>
                        <div className="text-[15px] font-semibold">{top.score}% fit</div>
                        <div className="text-[14px] text-[var(--text-2)]">Based on 6 lifestyle signals</div>
                      </div>
                    </div>
                    <motion.button
                      type="button"
                      onClick={() => {
                        document.getElementById("hinge-feed")?.scrollIntoView({ behavior: "smooth" });
                      }}
                      className="mt-10 inline-flex items-center gap-2 text-[15px] font-semibold text-[var(--accent)]"
                      animate={{ y: [0, 3, 0] }}
                      transition={{ duration: 1.6, repeat: Infinity, ease: "easeInOut" }}
                    >
                      Scroll to learn more <ChevronDown size={16} />
                    </motion.button>
                  </div>
                )}
              </div>

              {/* Mobile scroll cue */}
              <motion.button
                type="button"
                onClick={() => document.getElementById("hinge-feed")?.scrollIntoView({ behavior: "smooth" })}
                className="mx-auto mt-8 flex items-center gap-1 text-[13px] font-medium text-[var(--text-3)] lg:hidden"
                animate={{ y: [0, 4, 0] }}
                transition={{ duration: 1.6, repeat: Infinity, ease: "easeInOut" }}
              >
                Scroll for more <ChevronDown size={14} />
              </motion.button>
            </section>

            {/* Hinge feed — full width content */}
            {top && (
              <section id="hinge-feed" className="bg-[var(--bg)] px-4 py-12 sm:px-8 lg:px-12 lg:py-16">
                <HingeFeed
                  candidate={top}
                  onLikeSection={() => onSwipe(top, "like")}
                  onPass={() => onSwipe(top, "nope")}
                />
              </section>
            )}
          </>
        )}
      </PageFade>

      <AnimatePresence>
        {matchPop && (
          <MatchModal
            profile={matchPop.profile}
            matchId={matchPop.matchId}
            onClose={() => setMatchPop(null)}
          />
        )}
      </AnimatePresence>
    </Shell>
  );
}

function RoundAction({
  children,
  onClick,
  color,
  size,
  disabled,
  "aria-label": ariaLabel,
}: {
  children: ReactNode;
  onClick: () => void;
  color: string;
  size: number;
  disabled?: boolean;
  "aria-label"?: string;
}) {
  return (
    <motion.button
      type="button"
      whileHover={disabled ? undefined : { scale: 1.08 }}
      whileTap={disabled ? undefined : { scale: 0.9 }}
      disabled={disabled}
      onClick={onClick}
      aria-label={ariaLabel}
      className="grid place-items-center rounded-full bg-[var(--surface)] disabled:opacity-35"
      style={{ width: size, height: size, color, boxShadow: "var(--shadow-card)" }}
    >
      {children}
    </motion.button>
  );
}

function DeckCard({
  candidate,
  index,
  active,
  onSwipe,
  photoIdx,
  onPhotoChange,
}: {
  candidate: Candidate;
  index: number;
  active: boolean;
  onSwipe: (kind: SwipeKind) => void;
  photoIdx: number;
  onPhotoChange?: (n: number) => void;
}) {
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const rotate = useTransform(x, [-220, 220], [-14, 14]);
  const likeOp = useTransform(x, [20, 100], [0, 1]);
  const nopeOp = useTransform(x, [-20, -100], [0, 1]);
  const superOp = useTransform(y, [-20, -110], [0, 1]);
  const p = candidate.profile;
  // Always use gradient + initials placeholders (no real person photos).
  const photoCount = 3;

  function dragEnd(_: unknown, info: PanInfo) {
    const { offset, velocity } = info;
    if (offset.y < -110 || velocity.y < -700) return onSwipe("super");
    if (offset.x > 100 || velocity.x > 650) onSwipe("like");
    else if (offset.x < -100 || velocity.x < -650) onSwipe("nope");
  }

  useEffect(() => {
    if (!active) return;
    const onKey = (e: KeyboardEvent) => {
      if (["INPUT", "TEXTAREA"].includes((e.target as HTMLElement).tagName)) return;
      if (e.key === "ArrowRight") onSwipe("like");
      if (e.key === "ArrowLeft") onSwipe("nope");
      if (e.key === "ArrowUp") onSwipe("super");
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [active, onSwipe]);

  return (
    <motion.div
      className="absolute inset-0 touch-none overflow-hidden rounded-[20px] bg-[var(--surface)] shadow-[var(--shadow-pop)]"
      style={{
        x: active ? x : 0,
        y: active ? y : 0,
        rotate: active ? rotate : 0,
        zIndex: 20 - index,
      }}
      drag={active ? true : false}
      dragConstraints={{ left: 0, right: 0, top: 0, bottom: 0 }}
      dragElastic={0.9}
      onDragEnd={dragEnd}
      initial={{ scale: 0.96, opacity: 0 }}
      animate={{
        scale: index === 0 ? 1 : 0.97,
        opacity: 1,
        y: index === 0 ? 0 : 10,
      }}
      exit={{ opacity: 0, x: 320, transition: { duration: 0.28, ease: [0.25, 0.1, 0.25, 1] } }}
      transition={{ type: "spring", stiffness: 340, damping: 28 }}
    >
      <div
        className="absolute inset-0 bg-cover bg-center"
        style={{
          background: gradientFor(p.name),
          filter: photoIdx ? `hue-rotate(${photoIdx * 28}deg)` : undefined,
        }}
      >
        <div className="grid h-full place-items-center pb-28 text-8xl font-bold text-white/80">
          {initials(p.name)}
        </div>
      </div>

      {active && onPhotoChange && (
        <>
          <button
            type="button"
            aria-label="Previous photo"
            className="absolute inset-y-0 left-0 z-20 w-1/3"
            onClick={(e) => {
              e.stopPropagation();
              onPhotoChange(Math.max(0, photoIdx - 1));
            }}
          />
          <button
            type="button"
            aria-label="Next photo"
            className="absolute inset-y-0 right-0 z-20 w-1/3"
            onClick={(e) => {
              e.stopPropagation();
              onPhotoChange(Math.min(photoCount - 1, photoIdx + 1));
            }}
          />
        </>
      )}

      <div className="absolute inset-x-3 top-3 z-30 flex gap-1.5">
        {Array.from({ length: photoCount }).map((_, i) => (
          <span key={i} className={cn("h-[3px] flex-1 rounded-full", i === photoIdx ? "bg-white" : "bg-white/40")} />
        ))}
      </div>

      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-[50%] bg-gradient-to-t from-black/85 via-black/30 to-transparent" />

      <div className="absolute right-4 top-10 z-30 rounded-full bg-white/90 p-0.5 lg:hidden">
        <ScoreRing score={candidate.score} size={46} />
      </div>

      <motion.div
        style={{ opacity: likeOp }}
        className="pointer-events-none absolute left-5 top-14 -rotate-12 rounded-[4px] border-[4px] border-[#2dd36f] px-3 py-0.5 text-[32px] font-extrabold tracking-[0.06em] text-[#2dd36f]"
      >
        LIKE
      </motion.div>
      <motion.div
        style={{ opacity: nopeOp }}
        className="pointer-events-none absolute right-5 top-14 rotate-12 rounded-[4px] border-[4px] border-[#ff4458] px-3 py-0.5 text-[32px] font-extrabold tracking-[0.06em] text-[#ff4458]"
      >
        NOPE
      </motion.div>
      <motion.div
        style={{ opacity: superOp }}
        className="pointer-events-none absolute left-1/2 top-16 -translate-x-1/2 rounded-[4px] border-[4px] border-[#1a9fff] px-3 py-0.5 text-[24px] font-extrabold tracking-[0.08em] text-[#1a9fff]"
      >
        SUPER
      </motion.div>

      <div className="pointer-events-none absolute inset-x-0 bottom-0 z-10 space-y-2 p-5 text-white sm:p-6">
        <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
          <span className="text-[28px] font-bold tracking-[-0.02em] sm:text-[32px]">{p.name.split(" ")[0]}</span>
          <span className="text-[20px] font-semibold opacity-90 sm:text-[24px]">{p.company}</span>
        </div>
        <div className="flex items-center gap-1.5 text-[14px] text-white/90">
          <GraduationCap size={15} />
          <span className="truncate">{p.school || "Verified intern"} · {p.internship_city}</span>
        </div>
        <div className="flex items-center gap-1.5 text-[14px] text-white/80">
          <MapPin size={15} />
          <span>
            {fmtDateRange(p.start_date, p.end_date)} · {money(p.budget_min)}-{money(p.budget_max)}
          </span>
        </div>
        <div className="flex flex-wrap gap-2 pt-1">
          {(candidate.reasons || []).slice(0, 3).map((r) => (
            <span key={r} className="rounded-full bg-white/15 px-3 py-1 text-[12px] backdrop-blur">
              {r}
            </span>
          ))}
        </div>
      </div>
    </motion.div>
  );
}

function HingeFeed({
  candidate,
  onLikeSection,
  onPass,
}: {
  candidate: Candidate;
  onLikeSection: () => void;
  onPass: () => void;
}) {
  const p = candidate.profile;
  const prompts = promptsFor(p, candidate.reasons || []);
  return (
    <div className="relative mx-auto max-w-[720px]">
      <div className="mb-10 text-center lg:text-left">
        <h2 className="t-title1">{p.name}</h2>
        <p className="mt-2 text-[19px] text-[var(--text-2)]">
          {p.company}
          {p.school ? ` · ${p.school}` : ""} · {p.internship_city}
        </p>
      </div>

      {/* Basics — open grid, not a cramped box */}
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.2 }}
        className="mb-8 grid grid-cols-2 gap-x-6 gap-y-4 sm:grid-cols-3 md:grid-cols-4"
      >
        <InfoChip icon={<Briefcase size={16} />} label={p.company} />
        <InfoChip icon={<GraduationCap size={16} />} label={p.school || "School TBD"} />
        <InfoChip icon={<MapPin size={16} />} label={p.internship_city} />
        <InfoChip icon={<Calendar size={16} />} label={fmtDateRange(p.start_date, p.end_date)} />
        <InfoChip icon={<Wallet size={16} />} label={`${money(p.budget_min)}-${money(p.budget_max)}/mo`} />
        <InfoChip icon={<Sparkles size={16} />} label={`${CLEAN[p.cleanliness]} · ${SLEEP[p.sleep_schedule]}`} />
        <InfoChip icon={<Moon size={16} />} label={`Guests ${GUESTS[p.guests_preference].toLowerCase()}`} />
        <InfoChip icon={<Check size={16} />} label={p.smoking ? "Smokes" : "No smoking"} />
      </motion.div>

      <div className="space-y-5">
        {[0, 1].map((i) => (
          <HingeCard key={`photo-${i}`} onLike={onLikeSection}>
            <div
              className="relative aspect-[4/5] w-full bg-cover bg-center sm:aspect-[5/4]"
              style={{ background: gradientFor(p.name + i) }}
            >
              <div className="grid h-full place-items-center text-7xl font-bold text-white/75">
                {initials(p.name)}
              </div>
            </div>
          </HingeCard>
        ))}

        {prompts.map((item, i) => (
          <motion.div
            key={item.q}
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.45, delay: 0.04 * i, ease: [0.25, 0.1, 0.25, 1] }}
          >
            {"options" in item ? (
              <HingeCard onLike={onLikeSection}>
                <div className="p-6 sm:p-8">
                  <p className="text-[16px] font-semibold">{item.q}</p>
                  <div className="mt-5 grid gap-2 sm:grid-cols-2">
                    {item.options.map((opt) => (
                      <button
                        key={opt}
                        type="button"
                        onClick={onLikeSection}
                        className="flex items-center justify-between rounded-[16px] bg-[var(--bg-alt)] px-4 py-3.5 text-left text-[15px] font-medium transition-colors hover:bg-[color-mix(in_srgb,var(--accent)_10%,var(--bg-alt))]"
                      >
                        <span>{opt}</span>
                        <Heart size={18} className="shrink-0 text-[var(--accent)]" />
                      </button>
                    ))}
                  </div>
                </div>
              </HingeCard>
            ) : (
              <HingeCard onLike={onLikeSection}>
                <div className="p-6 sm:p-8">
                  <p className="text-[16px] font-semibold">{item.q}</p>
                  <p className="mt-4 font-serif text-[24px] leading-snug tracking-[-0.02em] sm:text-[28px]">
                    {item.a}
                  </p>
                </div>
              </HingeCard>
            )}
          </motion.div>
        ))}

        <motion.div
          initial={{ opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="rounded-[20px] bg-[var(--bg-alt)] p-6 sm:p-8"
        >
          <p className="t-caption">Compatibility</p>
          <p className="mt-2 text-[40px] font-bold tracking-[-0.03em] text-[var(--accent)]">{candidate.score}%</p>
          <div className="mt-4 flex flex-wrap gap-2">
            {(candidate.reasons || []).map((r) => (
              <span key={r} className="rounded-full bg-[var(--surface)] px-3.5 py-2 text-[14px] font-medium">
                {r}
              </span>
            ))}
          </div>
        </motion.div>
      </div>

      {/* Bottom actions — full width, not overlapping content */}
      <div className="sticky bottom-6 z-20 mt-10 flex justify-center gap-5">
        <motion.button
          type="button"
          whileTap={{ scale: 0.92 }}
          onClick={onPass}
          className="grid h-16 w-16 place-items-center rounded-full bg-[var(--surface)] text-[#ff4458] shadow-[var(--shadow-pop)]"
          aria-label="Pass"
        >
          <X size={28} strokeWidth={2.4} />
        </motion.button>
        <motion.button
          type="button"
          whileTap={{ scale: 0.92 }}
          onClick={onLikeSection}
          className="grid h-16 w-16 place-items-center rounded-full bg-[var(--surface)] text-[#2dd36f] shadow-[var(--shadow-pop)]"
          aria-label="Like"
        >
          <Heart size={28} fill="currentColor" strokeWidth={0} />
        </motion.button>
      </div>
    </div>
  );
}

function InfoChip({ icon, label }: { icon: ReactNode; label: string }) {
  return (
    <span className="inline-flex items-center gap-2 text-[15px] text-[var(--text)]">
      <span className="text-[var(--text-3)]">{icon}</span>
      <span className="font-medium">{label}</span>
    </span>
  );
}

function HingeCard({ children, onLike }: { children: ReactNode; onLike: () => void }) {
  return (
    <div className="relative overflow-hidden rounded-[20px] bg-[var(--surface)] shadow-[var(--shadow-card)] ring-1 ring-[var(--separator)]">
      {children}
      <button
        type="button"
        onClick={onLike}
        aria-label="Like this"
        className="absolute bottom-4 right-4 grid h-12 w-12 place-items-center rounded-full bg-[var(--surface)] text-[var(--accent)] shadow-[var(--shadow-card)]"
      >
        <Heart size={22} />
      </button>
    </div>
  );
}

function MatchModal({
  profile,
  matchId,
  onClose,
}: {
  profile: Profile;
  matchId: string;
  onClose: () => void;
}) {
  return (
    <motion.div
      className="fixed inset-0 z-50 grid place-items-center bg-black/50 p-4 backdrop-blur-sm"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      onClick={onClose}
    >
      <motion.div
        initial={{ scale: 0.9, y: 20 }}
        animate={{ scale: 1, y: 0 }}
        exit={{ scale: 0.95, opacity: 0 }}
        transition={{ type: "spring", stiffness: 280, damping: 20 }}
        className="w-full max-w-sm rounded-[20px] bg-[var(--surface)] p-7 text-center shadow-[var(--shadow-pop)]"
        onClick={(e) => e.stopPropagation()}
      >
        <Flame size={28} className="mx-auto mb-3 fill-[var(--accent)] text-[var(--accent)]" strokeWidth={0} />
        <div className="mx-auto mb-4 flex justify-center -space-x-3">
          <Avatar name="You" size={64} />
          <Avatar name={profile.name} size={64} />
        </div>
        <div className="mb-1 text-[11px] font-bold uppercase tracking-[0.12em] text-[var(--accent)]">
          It&apos;s a match
        </div>
        <h2 className="t-title2">You and {profile.name.split(" ")[0]} both said yes.</h2>
        <p className="mt-2 text-[var(--text-2)]">Go say something before housing disappears.</p>
        <div className="mt-6 space-y-2">
          <Link to={`/matches/${matchId}`}>
            <Button block>Say hey</Button>
          </Link>
          <Button variant="quiet" block onClick={onClose}>
            Keep swiping
          </Button>
        </div>
      </motion.div>
    </motion.div>
  );
}
