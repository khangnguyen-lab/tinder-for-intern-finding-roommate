import { useState, type FormEvent, type ReactNode } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { Shell } from "@/components/shell";
import { Button } from "@/components/ui/button";
import { PageFade } from "@/components/ui/motion";
import { useApp, homeFor } from "@/lib/app-context";
import { api } from "@/lib/api";

function AuthCard({
  title,
  lede,
  cta,
  alt,
  demo,
  onSubmit,
}: {
  title: string;
  lede: string;
  cta: string;
  alt: ReactNode;
  demo?: boolean;
  onSubmit: (email: string, password: string) => Promise<void>;
}) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function handle(e: FormEvent) {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      await onSubmit(email.trim(), password);
    } catch (ex) {
      setError((ex as Error).message || "Something glitched. Try again?");
      setBusy(false);
    }
  }

  return (
    <PageFade className="flex items-center justify-center px-4 py-12">
      <motion.div
        layout
        initial={{ opacity: 0, y: 18, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ type: "spring", stiffness: 260, damping: 24 }}
        className="w-full max-w-md rounded-[20px] bg-[var(--surface)] p-7 shadow-[var(--shadow-card)]"
      >
        <h1 className="t-title2">{title}</h1>
        <p className="mt-2 text-[var(--text-2)]">{lede}</p>
        {error && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            className="mt-4 rounded-2xl bg-[color-mix(in_srgb,var(--red)_10%,transparent)] px-3 py-2.5 text-sm text-[var(--red)]"
          >
            {error}
          </motion.div>
        )}
        <form onSubmit={handle} className="mt-5 space-y-4">
          <label className="block space-y-1.5">
            <span className="text-sm font-semibold">Email</span>
            <input
              className="h-12 w-full rounded-[12px] border-0 bg-[var(--surface-2)] px-4 outline-none focus:shadow-[0_0_0_3px_color-mix(in_srgb,var(--accent)_25%,transparent)]"
              type="email"
              autoComplete="email"
              required
              placeholder="you@school.edu"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </label>
          <label className="block space-y-1.5">
            <span className="text-sm font-semibold">Password</span>
            <input
              className="h-12 w-full rounded-[12px] border-0 bg-[var(--surface-2)] px-4 outline-none focus:shadow-[0_0_0_3px_color-mix(in_srgb,var(--accent)_25%,transparent)]"
              type="password"
              autoComplete={demo ? "current-password" : "new-password"}
              required
              placeholder={demo ? "your password" : "8+ characters"}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </label>
          <Button type="submit" block disabled={busy}>
            {busy ? "One sec…" : cta}
          </Button>
        </form>
        <p className="mt-4 text-center text-sm text-[var(--text-2)]">{alt}</p>
        {demo && (
          <div className="mt-5 rounded-2xl bg-[var(--bg-alt)] p-3 text-sm text-[var(--text-2)]">
            <b className="text-[var(--text)]">Demo accounts</b> (tap to fill)
            <div className="mt-2 flex flex-wrap gap-2">
              {[
                ["alice@example.com", "Password123!"],
                ["admin@internroomie.com", "Admin123!"],
              ].map(([e, p]) => (
                <button
                  key={e}
                  type="button"
                  className="rounded-lg bg-[var(--surface)] px-2 py-1 font-mono text-xs hover:text-[var(--accent)]"
                  onClick={() => {
                    setEmail(e);
                    setPassword(p);
                  }}
                >
                  {e}
                </button>
              ))}
            </div>
          </div>
        )}
      </motion.div>
    </PageFade>
  );
}

export function LoginPage() {
  const { user, afterAuth } = useApp();
  const nav = useNavigate();
  if (user) return <Navigate to={homeFor(user)} replace />;

  return (
    <Shell>
      <AuthCard
        title="Hey, you're back."
        lede="Your matches probably missed you a little."
        cta="Log in"
        demo
        alt={
          <>
            New here? <Link className="font-semibold text-[var(--accent)]" to="/signup">Make an account</Link>
          </>
        }
        onSubmit={async (email, password) => {
          const u = await api.login(email, password);
          await afterAuth(u);
          nav(homeFor(u));
        }}
      />
    </Shell>
  );
}

export function SignupPage() {
  const { user, afterAuth } = useApp();
  const nav = useNavigate();
  if (user) return <Navigate to={homeFor(user)} replace />;

  return (
    <Shell>
      <AuthCard
        title="Let's get you set up."
        lede="Verified interns only. Offer letter required."
        cta="Create account"
        alt={
          <>
            Already in? <Link className="font-semibold text-[var(--accent)]" to="/login">Log in</Link>
          </>
        }
        onSubmit={async (email, password) => {
          const u = await api.register(email, password);
          await afterAuth(u);
          nav(homeFor(u));
        }}
      />
    </Shell>
  );
}
