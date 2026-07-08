import { useMemo, useState } from "react";
import { Navigate, useNavigate } from "react-router-dom";
import { AnimatePresence, LayoutGroup, motion } from "framer-motion";
import { Upload } from "lucide-react";
import { Shell } from "@/components/shell";
import { Button } from "@/components/ui/button";
import { MotionSwitch } from "@/components/ui/motion-switch";
import { PageFade } from "@/components/ui/motion";
import { useApp } from "@/lib/app-context";
import { api } from "@/lib/api";
import { useToast } from "@/components/ui/toast";
import { cn } from "@/lib/utils";

const STEPS = ["About you", "Internship", "Lifestyle", "Verify"];

type Draft = {
  name: string;
  school: string;
  bio: string;
  company: string;
  internship_city: string;
  start_date: string;
  end_date: string;
  budget_min: number;
  budget_max: number;
  cleanliness: number;
  sleep_schedule: "EARLY_BIRD" | "FLEXIBLE" | "NIGHT_OWL";
  guests_preference: "OFTEN" | "RARELY" | "NEVER";
  drinking: "YES" | "OCCASIONALLY" | "NO";
  smoking: boolean;
};

const empty: Draft = {
  name: "",
  school: "",
  bio: "",
  company: "",
  internship_city: "",
  start_date: "",
  end_date: "",
  budget_min: 1000,
  budget_max: 1600,
  cleanliness: 3,
  sleep_schedule: "FLEXIBLE",
  guests_preference: "RARELY",
  drinking: "OCCASIONALLY",
  smoking: false,
};

function Seg<T extends string>({
  value,
  onChange,
  options,
}: {
  value: T;
  onChange: (v: T) => void;
  options: [T, string][];
}) {
  return (
    <LayoutGroup>
      <div className="grid grid-flow-col auto-cols-fr gap-1 rounded-[12px] bg-[var(--surface-2)] p-1">
        {options.map(([v, label]) => (
          <button
            key={v}
            type="button"
            onClick={() => onChange(v)}
            className={cn(
              "relative rounded-xl px-2 py-2.5 text-sm font-semibold text-[var(--text-2)]",
              value === v && "text-[var(--text)]",
            )}
          >
            {value === v && (
              <motion.span
                layoutId="seg"
                className="absolute inset-0 rounded-xl bg-[var(--surface)] shadow-sm"
                transition={{ type: "spring", stiffness: 420, damping: 32 }}
              />
            )}
            <span className="relative z-10">{label}</span>
          </button>
        ))}
      </div>
    </LayoutGroup>
  );
}

export function OnboardingPage() {
  const { user, refreshMe } = useApp();
  const nav = useNavigate();
  const { toast } = useToast();
  const startStep = useMemo(() => (user?.has_profile ? 3 : 0), [user?.has_profile]);
  const [step, setStep] = useState(startStep);
  const [data, setData] = useState<Draft>(empty);
  const [error, setError] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);

  if (!user) return <Navigate to="/login" replace />;
  if (user.is_verified && user.has_profile) return <Navigate to="/swipe" replace />;
  if (user.has_profile && user.document_status === "PENDING") return <Navigate to="/pending" replace />;

  function set<K extends keyof Draft>(key: K, value: Draft[K]) {
    setData((d) => ({ ...d, [key]: value }));
  }

  async function next() {
    setError("");
    if (step === 0) {
      if (!data.name.trim()) return setError("Drop your name so people know who you are.");
      setStep(1);
      return;
    }
    if (step === 1) {
      if (!data.company.trim() || !data.internship_city.trim()) return setError("Company and city are required.");
      if (!data.start_date || !data.end_date || data.end_date < data.start_date)
        return setError("Dates look off. End should be after start.");
      if (!(data.budget_min >= 0) || !(data.budget_max >= data.budget_min))
        return setError("Budget max has to be at least the min.");
      setStep(2);
      return;
    }
    if (step === 2) {
      setBusy(true);
      try {
        await api.createProfile({
          name: data.name.trim(),
          school: data.school.trim() || null,
          bio: data.bio.trim() || null,
          company: data.company.trim(),
          internship_city: data.internship_city.trim(),
          start_date: data.start_date,
          end_date: data.end_date,
          budget_min: Number(data.budget_min),
          budget_max: Number(data.budget_max),
          cleanliness: data.cleanliness,
          sleep_schedule: data.sleep_schedule,
          guests_preference: data.guests_preference,
          drinking: data.drinking,
          smoking: data.smoking,
        } as never);
        await refreshMe();
        setStep(3);
      } catch (ex) {
        setError((ex as Error).message);
      } finally {
        setBusy(false);
      }
      return;
    }
  }

  async function submitDoc() {
    if (!file) return setError("Need that offer letter first.");
    setBusy(true);
    setError("");
    try {
      await api.uploadDocument(file);
      await refreshMe();
      toast("Sent. We'll take a look.", "ok");
      nav("/pending");
    } catch (ex) {
      setError((ex as Error).message);
    } finally {
      setBusy(false);
    }
  }

  const rejected = user.document_status === "REJECTED";

  return (
    <Shell>
      <PageFade className="mx-auto max-w-lg px-4 py-10 pb-28">
        <div className="mb-6 flex gap-2">
          {STEPS.map((_, i) => (
            <div key={i} className="h-1.5 flex-1 overflow-hidden rounded-full bg-[var(--surface-2)]">
              <motion.div
                className="h-full bg-[var(--accent)]"
                initial={false}
                animate={{ width: i <= step ? "100%" : "0%" }}
                transition={{ type: "spring", stiffness: 300, damping: 30 }}
              />
            </div>
          ))}
        </div>
        <p className="mb-2 text-xs font-bold uppercase tracking-[0.12em] text-[var(--text-3)]">
          Step {step + 1} of 4 · {STEPS[step]}
        </p>

        <AnimatePresence mode="wait">
          <motion.div
            key={step}
            initial={{ opacity: 0, x: 24 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -18 }}
            transition={{ type: "spring", stiffness: 320, damping: 30 }}
            className="space-y-4"
          >
            {error && (
              <div className="rounded-2xl bg-[color-mix(in_srgb,var(--red)_10%,transparent)] px-3 py-2.5 text-sm text-[var(--red)]">
                {error}
              </div>
            )}

            {step === 0 && (
              <>
                <h1 className="t-title2">Quick intro.</h1>
                <p className="text-[var(--text-2)]">This is what shows up on your card.</p>
                <Field label="Full name" value={data.name} onChange={(v) => set("name", v)} placeholder="Alex Rivera" />
                <Field label="School (optional)" value={data.school} onChange={(v) => set("school", v)} placeholder="State University" />
                <label className="block space-y-1.5">
                  <span className="text-sm font-semibold">Bio (optional)</span>
                  <textarea
                    className="min-h-24 w-full rounded-[12px] bg-[var(--surface-2)] px-4 py-3 outline-none focus:shadow-[0_0_0_3px_color-mix(in_srgb,var(--accent)_25%,transparent)]"
                    value={data.bio}
                    maxLength={1000}
                    placeholder="Anything a future roommate should know?"
                    onChange={(e) => set("bio", e.target.value)}
                  />
                </label>
              </>
            )}

            {step === 1 && (
              <>
                <h1 className="t-title2">Where you&apos;re interning?</h1>
                <p className="text-[var(--text-2)]">You&apos;ll only see people in the same city with overlapping dates.</p>
                <Field label="Company" value={data.company} onChange={(v) => set("company", v)} placeholder="Acme Corp" />
                <Field label="City" value={data.internship_city} onChange={(v) => set("internship_city", v)} placeholder="San Francisco, CA" />
                <div className="grid grid-cols-2 gap-3">
                  <Field label="Start" type="date" value={data.start_date} onChange={(v) => set("start_date", v)} />
                  <Field label="End" type="date" value={data.end_date} onChange={(v) => set("end_date", v)} />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <Field
                    label="Budget min"
                    type="number"
                    value={String(data.budget_min)}
                    onChange={(v) => set("budget_min", Number(v))}
                  />
                  <Field
                    label="Budget max"
                    type="number"
                    value={String(data.budget_max)}
                    onChange={(v) => set("budget_max", Number(v))}
                  />
                </div>
                <p className="text-xs text-[var(--text-3)]">Your share of rent, USD. People have to overlap this range.</p>
              </>
            )}

            {step === 2 && (
              <>
                <h1 className="t-title2">How you actually live.</h1>
                <p className="text-[var(--text-2)]">Be honest. There&apos;s no wrong answer, just bad matches.</p>
                <div>
                  <p className="mb-2 text-sm font-semibold">Cleanliness (1 chill, 5 spotless)</p>
                  <div className="grid grid-cols-5 gap-2">
                    {[1, 2, 3, 4, 5].map((n) => (
                      <button
                        key={n}
                        type="button"
                        onClick={() => set("cleanliness", n)}
                        className={cn(
                          "rounded-2xl py-3 text-sm font-bold",
                          data.cleanliness === n ? "bg-[var(--accent)] text-white" : "bg-[var(--surface-2)] text-[var(--text-2)]",
                        )}
                      >
                        {n}
                      </button>
                    ))}
                  </div>
                </div>
                <div>
                  <p className="mb-2 text-sm font-semibold">Sleep</p>
                  <Seg
                    value={data.sleep_schedule}
                    onChange={(v) => set("sleep_schedule", v)}
                    options={[
                      ["EARLY_BIRD", "Early bird"],
                      ["FLEXIBLE", "Flexible"],
                      ["NIGHT_OWL", "Night owl"],
                    ]}
                  />
                </div>
                <div>
                  <p className="mb-2 text-sm font-semibold">Guests</p>
                  <Seg
                    value={data.guests_preference}
                    onChange={(v) => set("guests_preference", v)}
                    options={[
                      ["OFTEN", "Often"],
                      ["RARELY", "Rarely"],
                      ["NEVER", "Never"],
                    ]}
                  />
                </div>
                <div>
                  <p className="mb-2 text-sm font-semibold">Drinking</p>
                  <Seg
                    value={data.drinking}
                    onChange={(v) => set("drinking", v)}
                    options={[
                      ["YES", "Yes"],
                      ["OCCASIONALLY", "Sometimes"],
                      ["NO", "No"],
                    ]}
                  />
                </div>
                <div className="flex items-center justify-between py-2">
                  <span className="font-semibold">I smoke</span>
                  <MotionSwitch checked={data.smoking} onCheckedChange={(v) => set("smoking", v)} label="I smoke" />
                </div>
              </>
            )}

            {step === 3 && (
              <>
                <h1 className="t-title2">
                  {rejected ? "One more try." : "Last thing. Prove the internship."}
                </h1>
                <p className="text-[var(--text-2)]">
                  Upload your offer letter (PDF or a clear photo). A real person reviews it, usually within a day. Other interns never see it.
                </p>
                <label className="flex cursor-pointer flex-col items-center gap-2 rounded-[18px] border border-dashed border-[var(--separator)] bg-[var(--surface)] px-6 py-10 text-center">
                  <Upload className="text-[var(--accent)]" />
                  <div className="font-semibold">{file ? file.name : "Drop your offer letter here"}</div>
                  <div className="text-sm text-[var(--text-3)]">
                    {file ? `${(file.size / 1024 / 1024).toFixed(1)} MB, ready` : "or tap to browse · PDF, JPG, PNG · 5 MB max"}
                  </div>
                  <input
                    type="file"
                    hidden
                    accept="application/pdf,image/jpeg,image/png,image/webp"
                    onChange={(e) => setFile(e.target.files?.[0] || null)}
                  />
                </label>
              </>
            )}
          </motion.div>
        </AnimatePresence>

        <div className="mt-8 flex items-center justify-between gap-3">
          {step > 0 && step < 3 ? (
            <Button variant="secondary" onClick={() => setStep((s) => s - 1)}>
              Back
            </Button>
          ) : (
            <span />
          )}
          {step < 3 ? (
            <Button onClick={next} disabled={busy}>
              {step === 2 ? (busy ? "Saving…" : "Save profile") : "Continue"}
            </Button>
          ) : (
            <Button onClick={submitDoc} disabled={busy || !file}>
              {busy ? "Uploading…" : "Send for review"}
            </Button>
          )}
        </div>
      </PageFade>
    </Shell>
  );
}

function Field({
  label,
  value,
  onChange,
  placeholder,
  type = "text",
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  type?: string;
}) {
  return (
    <label className="block space-y-1.5">
      <span className="text-sm font-semibold">{label}</span>
      <input
        type={type}
        className="h-12 w-full rounded-[12px] bg-[var(--surface-2)] px-4 outline-none focus:shadow-[0_0_0_3px_color-mix(in_srgb,var(--accent)_25%,transparent)]"
        value={value}
        placeholder={placeholder}
        onChange={(e) => onChange(e.target.value)}
      />
    </label>
  );
}

export function PendingPage() {
  const { user, refreshMe } = useApp();
  const nav = useNavigate();

  if (!user) return <Navigate to="/login" replace />;
  if (user.is_verified) return <Navigate to="/swipe" replace />;
  if (!user.has_profile) return <Navigate to="/onboarding" replace />;

  const rejected = user.document_status === "REJECTED";
  const noDoc = !user.document_status || user.document_status === "NONE";

  return (
    <Shell>
      <PageFade className="mx-auto flex max-w-lg flex-col items-center px-4 py-20 text-center">
        <motion.div
          animate={{ scale: [1, 1.04, 1] }}
          transition={{ duration: 2.4, repeat: Infinity }}
          className="mb-6 grid h-16 w-16 place-items-center rounded-3xl bg-[var(--surface)] shadow-[var(--shadow-card)]"
        >
          <Upload className="text-[var(--accent)]" />
        </motion.div>
        <h1 className="t-title2">
          {rejected ? "That one didn't clear." : noDoc ? "Almost there." : "You're in the queue."}
        </h1>
        <p className="mt-3 text-[var(--text-2)]">
          {rejected
            ? "Your offer letter didn't pass. Upload a clearer copy. PDF straight from the company works best."
            : noDoc
              ? "Upload your internship offer letter so we can verify you. Other people never see it."
              : "We check every offer letter by hand. Usually under a day. This page refreshes itself."}
        </p>
        <div className="mt-8 flex gap-3">
          {(rejected || noDoc) && (
            <Button onClick={() => nav("/onboarding")}>Upload again</Button>
          )}
          <Button
            variant="secondary"
            onClick={async () => {
              const u = await refreshMe();
              if (u?.is_verified) nav("/swipe");
            }}
          >
            Check status
          </Button>
        </div>
      </PageFade>
    </Shell>
  );
}
