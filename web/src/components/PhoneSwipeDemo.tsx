import { useCallback, useState, type ReactNode } from "react";
import {
  AnimatePresence,
  motion,
  useMotionValue,
  useTransform,
  type PanInfo,
} from "framer-motion";
import {
  Flame,
  GraduationCap,
  Heart,
  Info,
  MapPin,
  MessageCircle,
  RotateCcw,
  Star,
  User,
  Wifi,
  X,
  Zap,
} from "lucide-react";
import { cn, gradientFor, initials } from "@/lib/utils";

type DemoCard = {
  id: string;
  name: string;
  age: number;
  company: string;
  school: string;
  distance: string;
  city: string;
  dates: string;
  budget: string;
  score: number;
  photos: number;
  hueName: string;
  likesYou?: boolean;
};

const DEMO_DECK: DemoCard[] = [
  {
    id: "maya",
    name: "Maya",
    age: 21,
    company: "Figma",
    school: "Stanford",
    distance: "3 miles away",
    city: "San Francisco",
    dates: "Jun to Aug",
    budget: "$1.4k-$1.9k",
    score: 92,
    photos: 4,
    hueName: "Maya Patel",
    likesYou: true,
  },
  {
    id: "jordan",
    name: "Jordan",
    age: 22,
    company: "Stripe",
    school: "UC Berkeley",
    distance: "5 miles away",
    city: "San Francisco",
    dates: "May to Aug",
    budget: "$1.6k-$2.2k",
    score: 88,
    photos: 3,
    hueName: "Jordan Lee",
  },
  {
    id: "sam",
    name: "Sam",
    age: 20,
    company: "Notion",
    school: "UCLA",
    distance: "8 miles away",
    city: "San Francisco",
    dates: "Jun to Sep",
    budget: "$1.2k-$1.7k",
    score: 84,
    photos: 5,
    hueName: "Sam Rivera",
    likesYou: true,
  },
  {
    id: "alex",
    name: "Alex",
    age: 23,
    company: "Airbnb",
    school: "NYU",
    distance: "2 miles away",
    city: "San Francisco",
    dates: "Jun to Aug",
    budget: "$1.5k-$2.0k",
    score: 79,
    photos: 3,
    hueName: "Alex Kim",
  },
  {
    id: "riley",
    name: "Riley",
    age: 21,
    company: "Apple",
    school: "MIT",
    distance: "6 miles away",
    city: "San Francisco",
    dates: "Jul to Sep",
    budget: "$1.8k-$2.4k",
    score: 76,
    photos: 4,
    hueName: "Riley Chen",
  },
];

type SwipeKind = "like" | "nope" | "super";

export function PhoneSwipeDemo() {
  const [deck, setDeck] = useState(DEMO_DECK);
  const [history, setHistory] = useState<DemoCard[]>([]);
  const [matchName, setMatchName] = useState<string | null>(null);
  const [exitDir, setExitDir] = useState<1 | -1>(1);
  const [exitKind, setExitKind] = useState<SwipeKind>("like");
  const [photoIdx, setPhotoIdx] = useState(0);

  const swipe = useCallback((kind: SwipeKind) => {
    setDeck((prev) => {
      if (!prev.length) return prev;
      const top = prev[0];
      const liked = kind === "like" || kind === "super";
      setExitDir(liked ? 1 : -1);
      setExitKind(kind);
      setHistory((h) => [top, ...h]);
      setPhotoIdx(0);
      if (liked && top.likesYou) {
        setTimeout(() => setMatchName(top.name), 260);
      }
      return prev.slice(1);
    });
  }, []);

  const rewind = () => {
    setHistory((h) => {
      if (!h.length) return h;
      const [last, ...rest] = h;
      setMatchName(null);
      setPhotoIdx(0);
      setDeck((d) => [last, ...d]);
      return rest;
    });
  };

  const reset = () => {
    setMatchName(null);
    setHistory([]);
    setPhotoIdx(0);
    setDeck(DEMO_DECK);
  };

  const busy = !!matchName;
  const empty = deck.length === 0 && !matchName;

  return (
    <motion.div
      initial={{ opacity: 0, y: 28 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ type: "spring", stiffness: 140, damping: 18, delay: 0.12 }}
      className="relative mx-auto w-[min(100%,340px)] select-none"
    >
      <div className="relative rounded-[46px] bg-[#1d1d1f] p-[11px] shadow-[var(--shadow-pop)] ring-1 ring-black/25">
        <div className="absolute -left-[3px] top-[108px] h-7 w-[3px] rounded-l-sm bg-[#3a3a3c]" />
        <div className="absolute -left-[3px] top-[152px] h-12 w-[3px] rounded-l-sm bg-[#3a3a3c]" />
        <div className="absolute -left-[3px] top-[210px] h-12 w-[3px] rounded-l-sm bg-[#3a3a3c]" />
        <div className="absolute -right-[3px] top-[170px] h-[72px] w-[3px] rounded-r-sm bg-[#3a3a3c]" />

        <div className="relative overflow-hidden rounded-[36px] bg-white">
          {/* Notch (classic Tinder mock style) */}
          <div className="pointer-events-none absolute left-1/2 top-0 z-40 h-[28px] w-[120px] -translate-x-1/2 rounded-b-[16px] bg-black" />

          {/* Status bar */}
          <div className="relative z-30 flex items-center justify-between px-5 pb-0 pt-2.5 text-[11px] font-semibold text-[#1d1d1f]">
            <span className="tnum">9:41</span>
            <div className="flex items-center gap-1 opacity-80">
              <span className="flex items-end gap-[1.5px]">
                <i className="block h-[3px] w-[3px] rounded-[0.5px] bg-current" />
                <i className="block h-[5px] w-[3px] rounded-[0.5px] bg-current" />
                <i className="block h-[7px] w-[3px] rounded-[0.5px] bg-current" />
                <i className="block h-[9px] w-[3px] rounded-[0.5px] bg-current" />
              </span>
              <Wifi size={12} strokeWidth={2.2} />
              <span className="relative h-[9px] w-[18px] rounded-[2px] border border-current">
                <span className="absolute inset-[1.5px] right-[3px] rounded-[0.5px] bg-current" />
              </span>
            </div>
          </div>

          {/* Top nav: profile · flame · chat */}
          <div className="relative z-20 flex items-center justify-between px-5 pb-2 pt-2">
            <button type="button" className="grid h-8 w-8 place-items-center rounded-full text-[#c7c7cc]" aria-label="Profile">
              <User size={22} strokeWidth={1.8} />
            </button>
            <div className="grid h-9 w-9 place-items-center">
              <Flame size={28} className="fill-[#0071e3] text-[#0071e3]" strokeWidth={0} />
            </div>
            <button type="button" className="grid h-8 w-8 place-items-center rounded-full text-[#c7c7cc]" aria-label="Messages">
              <MessageCircle size={22} strokeWidth={1.8} />
            </button>
          </div>

          {/* Card stage */}
          <div className="relative mx-auto h-[430px] w-[calc(100%-18px)]">
            <AnimatePresence>
              {matchName && (
                <motion.div
                  key="match"
                  initial={{ opacity: 0, scale: 0.92 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ type: "spring", stiffness: 320, damping: 22 }}
                  className="absolute inset-0 z-50 flex flex-col items-center justify-center rounded-[12px] bg-white px-5 text-center shadow-[0_8px_30px_rgba(0,0,0,.12)]"
                >
                  <Flame size={28} className="mb-2 fill-[#0071e3] text-[#0071e3]" strokeWidth={0} />
                  <div className="mb-1 text-[11px] font-bold uppercase tracking-[0.12em] text-[#0071e3]">
                    It&apos;s a match
                  </div>
                  <h3 className="text-[22px] font-bold tracking-[-0.02em] text-[#1d1d1f]">
                    You and {matchName} both said yes.
                  </h3>
                  <p className="mt-2 text-[13px] text-[#6e6e73]">
                    This is what the real app does when scores line up.
                  </p>
                  <button
                    type="button"
                    onClick={() => setMatchName(null)}
                    className="mt-5 rounded-[980px] bg-[#0071e3] px-5 py-2.5 text-[14px] font-semibold text-white"
                  >
                    Keep swiping
                  </button>
                </motion.div>
              )}
            </AnimatePresence>

            {empty ? (
              <div className="flex h-full flex-col items-center justify-center rounded-[12px] bg-[#f5f5f7] px-6 text-center">
                <p className="text-[16px] font-semibold text-[#1d1d1f]">That&apos;s the demo deck.</p>
                <p className="mt-1 text-[13px] text-[#6e6e73]">Sign up to swipe real verified interns.</p>
                <button
                  type="button"
                  onClick={reset}
                  className="mt-4 inline-flex items-center gap-1.5 rounded-[980px] bg-white px-4 py-2 text-[13px] font-semibold text-[#1d1d1f] shadow-[0_4px_16px_rgba(0,0,0,.08)]"
                >
                  <RotateCcw size={14} strokeWidth={1.8} /> Replay
                </button>
              </div>
            ) : (
              <>
                {deck.length > 1 && (
                  <div className="absolute inset-x-1.5 top-2 bottom-0 rounded-[12px] bg-[#ebebef]" />
                )}
                <AnimatePresence initial={false}>
                  {deck
                    .slice(0, 2)
                    .map((card, i) => (
                      <DemoSwipeCard
                        key={card.id}
                        card={card}
                        index={i}
                        active={i === 0 && !busy}
                        exitDir={exitDir}
                        exitKind={exitKind}
                        photoIdx={i === 0 ? photoIdx : 0}
                        onPhotoChange={i === 0 ? setPhotoIdx : undefined}
                        onSwipe={swipe}
                      />
                    ))
                    .reverse()}
                </AnimatePresence>
              </>
            )}
          </div>

          {/* Five action buttons — Tinder sizes */}
          <div className="flex items-center justify-center gap-[10px] px-3 pb-3 pt-3.5">
            <RoundAction
              size={40}
              color="#f3b007"
              disabled={!history.length || busy}
              onClick={rewind}
              aria-label="Rewind"
            >
              <RotateCcw size={17} strokeWidth={2.6} />
            </RoundAction>
            <RoundAction
              size={54}
              color="#ff4458"
              disabled={empty || busy}
              onClick={() => swipe("nope")}
              aria-label="Nope"
            >
              <X size={28} strokeWidth={2.8} />
            </RoundAction>
            <RoundAction
              size={40}
              color="#1a9fff"
              disabled={empty || busy}
              onClick={() => swipe("super")}
              aria-label="Super like"
            >
              <Star size={17} fill="currentColor" strokeWidth={0} />
            </RoundAction>
            <RoundAction
              size={54}
              color="#2dd36f"
              disabled={empty || busy}
              onClick={() => swipe("like")}
              aria-label="Like"
            >
              <Heart size={25} fill="currentColor" strokeWidth={0} />
            </RoundAction>
            <RoundAction
              size={40}
              color="#a020f0"
              disabled={empty || busy}
              onClick={() => swipe("super")}
              aria-label="Boost"
            >
              <Zap size={17} fill="currentColor" strokeWidth={0} />
            </RoundAction>
          </div>

          <div className="mx-auto mb-2 h-1 w-[110px] rounded-full bg-black/20" />
        </div>
      </div>

      <p className="mt-4 text-center text-[13px] text-[var(--text-3)]">
        Drag the card · tap sides to flip photos · or use the buttons
      </p>
    </motion.div>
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
      className="grid place-items-center rounded-full bg-white disabled:opacity-35"
      style={{
        width: size,
        height: size,
        color,
        boxShadow: "0 2px 10px rgba(0,0,0,.12)",
        border: "1px solid rgba(0,0,0,.04)",
      }}
    >
      {children}
    </motion.button>
  );
}

function DemoSwipeCard({
  card,
  index,
  active,
  onSwipe,
  exitDir,
  exitKind,
  photoIdx,
  onPhotoChange,
}: {
  card: DemoCard;
  index: number;
  active: boolean;
  onSwipe: (kind: SwipeKind) => void;
  exitDir: 1 | -1;
  exitKind: SwipeKind;
  photoIdx: number;
  onPhotoChange?: (n: number) => void;
}) {
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const rotate = useTransform(x, [-220, 220], [-18, 18]);
  const likeOp = useTransform(x, [20, 100], [0, 1]);
  const nopeOp = useTransform(x, [-20, -100], [0, 1]);
  const superOp = useTransform(y, [-20, -110], [0, 1]);

  function dragEnd(_: unknown, info: PanInfo) {
    const { offset, velocity } = info;
    if (offset.y < -110 || velocity.y < -700) {
      onSwipe("super");
      return;
    }
    if (offset.x > 100 || velocity.x > 650) onSwipe("like");
    else if (offset.x < -100 || velocity.x < -650) onSwipe("nope");
  }

  const exitRotate = exitKind === "super" ? 0 : exitDir > 0 ? 22 : -22;
  const exitX = exitKind === "super" ? 0 : exitDir * 420;
  const exitY = exitKind === "super" ? -480 : exitDir * 40;

  // Slight hue shift per photo so tap-to-flip feels real
  const photoHueShift = photoIdx * 28;

  return (
    <motion.div
      className={cn(
        "absolute inset-0 touch-none overflow-hidden rounded-[12px] bg-white",
        "shadow-[0_8px_24px_rgba(0,0,0,.16)]",
      )}
      style={{
        x: active ? x : 0,
        y: active ? y : 0,
        rotate: active ? rotate : 0,
        zIndex: 20 - index,
      }}
      drag={active ? true : false}
      dragConstraints={{ left: 0, right: 0, top: 0, bottom: 0 }}
      dragElastic={0.92}
      onDragEnd={dragEnd}
      initial={{ scale: 0.96, opacity: 0 }}
      animate={{
        scale: index === 0 ? 1 : 0.975,
        opacity: 1,
        y: index === 0 ? 0 : 6,
      }}
      exit={{
        x: exitX,
        y: exitY,
        opacity: 0,
        rotate: exitRotate,
        transition: { duration: 0.32, ease: [0.25, 0.1, 0.25, 1] },
      }}
      transition={{ type: "spring", stiffness: 360, damping: 28 }}
    >
      {/* Full-bleed photo */}
      <div
        className="absolute inset-0 transition-[filter] duration-200"
        style={{
          background: gradientFor(card.hueName),
          filter: photoIdx ? `hue-rotate(${photoHueShift}deg)` : undefined,
        }}
      >
        <div className="grid h-full place-items-center pb-28 text-7xl font-bold text-white/80">
          {initials(card.name)}
        </div>
      </div>

      {/* Tap zones to flip photos (Tinder left/right of card) */}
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
              onPhotoChange(Math.min(card.photos - 1, photoIdx + 1));
            }}
          />
        </>
      )}

      {/* Photo progress bars */}
      <div className="absolute inset-x-2 top-2 z-30 flex gap-1">
        {Array.from({ length: card.photos }).map((_, i) => (
          <span
            key={i}
            className={cn(
              "h-[3px] flex-1 rounded-full",
              i === photoIdx ? "bg-white" : "bg-white/40",
            )}
          />
        ))}
      </div>

      {/* Bottom scrim */}
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-[48%] bg-gradient-to-t from-black/85 via-black/40 to-transparent" />

      {/* LIKE / NOPE / SUPER stamps */}
      <motion.div
        style={{ opacity: likeOp }}
        className="pointer-events-none absolute left-4 top-10 -rotate-12 rounded-[4px] border-[4px] border-[#2dd36f] px-3 py-0.5 text-[30px] font-extrabold tracking-[0.06em] text-[#2dd36f]"
      >
        LIKE
      </motion.div>
      <motion.div
        style={{ opacity: nopeOp }}
        className="pointer-events-none absolute right-4 top-10 rotate-12 rounded-[4px] border-[4px] border-[#ff4458] px-3 py-0.5 text-[30px] font-extrabold tracking-[0.06em] text-[#ff4458]"
      >
        NOPE
      </motion.div>
      <motion.div
        style={{ opacity: superOp }}
        className="pointer-events-none absolute left-1/2 top-12 -translate-x-1/2 rounded-[4px] border-[4px] border-[#1a9fff] px-3 py-0.5 text-[22px] font-extrabold tracking-[0.08em] text-[#1a9fff]"
      >
        SUPER
      </motion.div>

      {/* Info overlay — Jane Doe layout */}
      <div className="pointer-events-none absolute inset-x-0 bottom-0 z-10 p-4 text-white">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <div className="flex items-baseline gap-2">
              <span className="truncate text-[26px] font-bold leading-none tracking-[-0.02em]">
                {card.name}
              </span>
              <span className="text-[24px] font-semibold leading-none opacity-95">{card.age}</span>
            </div>
            <div className="mt-2 flex items-center gap-1.5 text-[13px] font-medium text-white/95">
              <GraduationCap size={14} strokeWidth={2} />
              <span className="truncate">{card.school} · {card.company}</span>
            </div>
            <div className="mt-1 flex items-center gap-1.5 text-[13px] text-white/85">
              <MapPin size={14} strokeWidth={2} />
              <span>{card.distance}</span>
            </div>
            {card.likesYou && (
              <div className="mt-2 inline-flex rounded-full bg-white/20 px-2.5 py-1 text-[10px] font-semibold backdrop-blur">
                Likes you · {card.score}% fit
              </div>
            )}
          </div>
          <div className="mt-1 grid h-7 w-7 shrink-0 place-items-center rounded-full border-[1.5px] border-white/90 text-white">
            <Info size={14} strokeWidth={2.2} />
          </div>
        </div>
      </div>
    </motion.div>
  );
}
