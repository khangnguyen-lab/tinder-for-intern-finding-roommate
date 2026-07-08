import { Link, Navigate } from "react-router-dom";
import { motion } from "framer-motion";
import { MessageCircle, Shield, Sparkles } from "lucide-react";
import { Shell } from "@/components/shell";
import { Button } from "@/components/ui/button";
import { PageFade, Reveal, Stagger, StaggerItem } from "@/components/ui/motion";
import { PhoneSwipeDemo } from "@/components/PhoneSwipeDemo";
import { useApp } from "@/lib/app-context";

const signals = [
  ["Budget overlap", 30],
  ["Cleanliness", 20],
  ["Sleep schedule", 15],
  ["Guests", 15],
  ["Smoking", 10],
  ["Drinking", 10],
] as const;

export function LandingPage() {
  const { user, homeFor } = useApp();
  if (user) return <Navigate to={homeFor(user)} replace />;

  return (
    <Shell>
      <PageFade>
        {/* Hero — Apple-style centered stack */}
        <section className="bg-[var(--bg-alt)] px-5 pb-16 pt-16 text-center sm:px-6 sm:pb-20 sm:pt-20">
          <div className="mx-auto flex max-w-[980px] flex-col items-center">
            <motion.h1
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              className="t-hero"
            >
              InternRoomie
            </motion.h1>
            <motion.p
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.06 }}
              className="mt-3 max-w-[520px] text-[21px] font-normal leading-snug tracking-[-0.016em] text-[var(--text)] sm:text-[24px]"
            >
              Roommate matching for internship summer.
            </motion.p>
            <motion.p
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1 }}
              className="mt-3 whitespace-nowrap text-[17px] leading-relaxed text-[var(--text-2)] max-[520px]:whitespace-normal max-[520px]:px-2"
            >
              Same city. Same dates. Real offer letters. Swipe people who won&apos;t lose it over dishes.
            </motion.p>
            <motion.div
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.14 }}
              className="mt-7 flex flex-wrap items-center justify-center gap-3"
            >
              <Link to="/signup">
                <Button size="lg">I&apos;m in</Button>
              </Link>
              <Link to="/login">
                <Button size="lg" variant="outline">
                  Log in
                </Button>
              </Link>
            </motion.div>

            <div className="mt-14 w-full flex justify-center sm:mt-16">
              <PhoneSwipeDemo />
            </div>
          </div>
        </section>

        {/* Features */}
        <section className="bg-[var(--bg)] px-5 py-20 text-center sm:px-6 sm:py-[96px]">
          <div className="mx-auto max-w-[980px]">
            <Reveal className="mx-auto mb-14">
              <h2 className="t-title1 whitespace-nowrap max-[720px]:whitespace-normal">Less guessing. More &quot;oh we&apos;d vibe.&quot;</h2>
              <p className="mt-4 whitespace-nowrap text-[19px] text-[var(--text-2)] max-[720px]:whitespace-normal max-[720px]:px-2">
                Every profile gets checked. Every match gets a score. You see why before you swipe.
              </p>
            </Reveal>
            <Stagger className="grid gap-6 text-left md:grid-cols-3 md:gap-8">
              {[
                {
                  icon: Shield,
                  title: "Humans check the letter",
                  body: "Upload your offer letter. We look at it ourselves. No letter, no swiping. Simple.",
                },
                {
                  icon: Sparkles,
                  title: "Six things that matter",
                  body: "Budget, cleanliness, sleep, guests, smoking, drinking. Weighted into one score with the reasons right on the card.",
                },
                {
                  icon: MessageCircle,
                  title: "Chat that feels live",
                  body: "Match and start planning right away. Typing bubbles, read receipts, the whole thing.",
                },
              ].map((f) => (
                <StaggerItem key={f.title}>
                  <motion.div whileHover={{ y: -3 }} className="h-full rounded-[18px] bg-[var(--bg-alt)] p-7">
                    <div className="mb-5 grid h-11 w-11 place-items-center rounded-[12px] bg-[var(--surface)] text-[var(--accent)] shadow-[var(--shadow-card)]">
                      <f.icon size={20} strokeWidth={1.8} />
                    </div>
                    <h3 className="t-title3">{f.title}</h3>
                    <p className="mt-2 text-[15px] leading-relaxed text-[var(--text-2)]">{f.body}</p>
                  </motion.div>
                </StaggerItem>
              ))}
            </Stagger>
          </div>
        </section>

        {/* How it works */}
        <section className="bg-[var(--bg-alt)] px-5 py-20 text-center sm:px-6 sm:py-[96px]">
          <div className="mx-auto max-w-[980px]">
            <Reveal className="mx-auto mb-14">
              <h2 className="t-title1 whitespace-nowrap max-[720px]:whitespace-normal">Three steps. Then you&apos;re house hunting.</h2>
            </Reveal>
            <Stagger className="grid gap-10 text-left md:grid-cols-3 md:gap-8">
              {[
                ["1", "Get verified", "Make a profile, drop your offer letter. Usually cleared in under a day."],
                ["2", "Swipe your people", "Only interns in your city with overlapping dates and budgets, ranked by fit."],
                ["3", "Lock it in", "Match, chat, and grab a place before summer housing goes feral."],
              ].map(([n, t, b], i) => (
                <StaggerItem key={t}>
                  <div className="text-center md:text-left">
                    <div className="tnum text-[48px] font-bold tracking-[-0.03em] text-[var(--accent)]">{n}</div>
                    <h3 className="t-title3 mt-2">{t}</h3>
                    <p className="mt-2 text-[15px] leading-relaxed text-[var(--text-2)]">{b}</p>
                    <motion.div
                      className="mx-auto mt-5 h-0.5 origin-center rounded-full bg-[var(--accent)] md:mx-0 md:origin-left"
                      initial={{ scaleX: 0 }}
                      whileInView={{ scaleX: 1 }}
                      viewport={{ once: true }}
                      transition={{ delay: 0.15 * i, duration: 0.6 }}
                    />
                  </div>
                </StaggerItem>
              ))}
            </Stagger>
          </div>
        </section>

        {/* Score */}
        <section className="bg-[var(--bg)] px-5 py-20 text-center sm:px-6 sm:py-[96px]">
          <div className="mx-auto max-w-[680px]">
            <Reveal className="mb-10">
              <h2 className="t-title1 whitespace-nowrap max-[640px]:whitespace-normal">Compatibility out of 100</h2>
              <p className="mt-4 whitespace-nowrap text-[19px] text-[var(--text-2)] max-[720px]:whitespace-normal max-[720px]:px-2">
                City, dates, and budget have to overlap first. Then we score the lifestyle stuff.
              </p>
            </Reveal>
            <div className="space-y-2 text-left">
              {signals.map(([name, pts], i) => (
                <Reveal key={name} delay={i * 0.05}>
                  <div className="grid grid-cols-[1fr_auto] items-center gap-3 rounded-[18px] bg-[var(--bg-alt)] px-4 py-3.5 sm:grid-cols-[140px_1fr_40px]">
                    <span className="text-[15px] font-semibold">{name}</span>
                    <div className="col-span-2 h-1.5 overflow-hidden rounded-full bg-[var(--surface)] sm:col-span-1">
                      <motion.div
                        className="h-full rounded-full bg-[var(--accent)]"
                        initial={{ width: 0 }}
                        whileInView={{ width: `${(pts / 30) * 100}%` }}
                        viewport={{ once: true }}
                        transition={{ duration: 0.7, delay: 0.08 * i, ease: [0.25, 0.1, 0.25, 1] }}
                      />
                    </div>
                    <span className="tnum text-[15px] font-semibold text-[var(--text-2)]">{pts}</span>
                  </div>
                </Reveal>
              ))}
            </div>
          </div>
        </section>

        {/* Closing CTA */}
        <section className="bg-[var(--bg-alt)] px-5 py-20 text-center sm:px-6 sm:py-[96px]">
          <Reveal className="mx-auto">
            <h2 className="t-title1 whitespace-nowrap max-[800px]:whitespace-normal">
              Summer moves fast. Get your roommate sorted first.
            </h2>
            <p className="mt-4 whitespace-nowrap text-[19px] text-[var(--text-2)] max-[520px]:whitespace-normal">Free for interns. Like four minutes to set up.</p>
            <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
              <Link to="/signup">
                <Button size="lg">I&apos;m in</Button>
              </Link>
              <Link to="/login">
                <Button size="lg" variant="outline">
                  Log in
                </Button>
              </Link>
            </div>
          </Reveal>
        </section>

        <footer className="border-t border-[var(--separator)] bg-[var(--bg)] py-10 text-center text-[12px] text-[var(--text-3)]">
          InternRoomie. Roommate matching for internship season.
          <span className="mx-2">·</span>
          no trackers, ever
        </footer>
      </PageFade>
    </Shell>
  );
}
