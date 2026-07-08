import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Flame } from "lucide-react";

/**
 * Apple power-on style boot: solid blue field, white flame centered
 * (same Flame mark as the in-phone demo), then fades into the app.
 */
export function BootSplash({ ready = true }: { ready?: boolean }) {
  const [visible, setVisible] = useState(true);
  const [phase, setPhase] = useState<"in" | "hold" | "out">("in");

  useEffect(() => {
    const tIn = window.setTimeout(() => setPhase("hold"), 700);
    return () => window.clearTimeout(tIn);
  }, []);

  useEffect(() => {
    if (phase !== "hold" || !ready) return;
    const tHold = window.setTimeout(() => setPhase("out"), 900);
    return () => window.clearTimeout(tHold);
  }, [phase, ready]);

  useEffect(() => {
    if (phase !== "out") return;
    const tOut = window.setTimeout(() => setVisible(false), 650);
    return () => window.clearTimeout(tOut);
  }, [phase]);

  useEffect(() => {
    if (!visible) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [visible]);

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          key="boot"
          className="fixed inset-0 z-[9999] grid place-items-center"
          style={{ background: "#0071e3" }}
          initial={{ opacity: 1 }}
          animate={{ opacity: phase === "out" ? 0 : 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.55, ease: [0.4, 0, 0.2, 1] }}
          aria-hidden={!visible}
        >
          <motion.div
            className="text-white"
            initial={{ opacity: 0, scale: 0.88 }}
            animate={
              phase === "in"
                ? { opacity: 1, scale: 1 }
                : phase === "hold"
                  ? { opacity: 1, scale: 1 }
                  : { opacity: 0, scale: 1.04 }
            }
            transition={
              phase === "in"
                ? { duration: 0.75, ease: [0.25, 0.1, 0.25, 1] }
                : phase === "out"
                  ? { duration: 0.45, ease: [0.4, 0, 0.2, 1] }
                  : { duration: 0.3 }
            }
            style={{
              filter:
                phase === "hold"
                  ? "drop-shadow(0 0 36px rgba(255,255,255,0.35))"
                  : "drop-shadow(0 0 0 rgba(255,255,255,0))",
              transition: "filter 0.8s ease",
            }}
          >
            <Flame
              size={88}
              className="fill-white text-white sm:h-[104px] sm:w-[104px]"
              strokeWidth={0}
            />
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
