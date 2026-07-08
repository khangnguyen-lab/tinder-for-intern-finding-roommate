import { createContext, useCallback, useContext, useState, type ReactNode } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { AlertCircle, Check, Sparkles } from "lucide-react";
import { cn } from "@/lib/utils";

type Toast = { id: number; message: string; kind: "info" | "ok" | "err" };

type ToastApi = { toast: (message: string, kind?: Toast["kind"]) => void };

const Ctx = createContext<ToastApi | null>(null);

let seq = 0;

export function ToastProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<Toast[]>([]);

  const toast = useCallback((message: string, kind: Toast["kind"] = "info") => {
    const id = ++seq;
    setItems((prev) => [...prev, { id, message, kind }]);
    setTimeout(() => setItems((prev) => prev.filter((t) => t.id !== id)), 3200);
  }, []);

  return (
    <Ctx.Provider value={{ toast }}>
      {children}
      <div className="pointer-events-none fixed inset-x-0 bottom-6 z-[80] flex flex-col items-center gap-2 px-4">
        <AnimatePresence>
          {items.map((t) => (
            <motion.div
              key={t.id}
              layout
              initial={{ opacity: 0, y: 16, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 8, scale: 0.96 }}
              transition={{ type: "spring", stiffness: 420, damping: 28 }}
              className={cn(
                "pointer-events-auto flex max-w-md items-center gap-2 rounded-2xl px-4 py-3 text-sm shadow-[var(--shadow-card)] backdrop-blur-xl",
                t.kind === "ok" && "bg-[color-mix(in_srgb,var(--green)_14%,var(--surface))] text-[var(--green)]",
                t.kind === "err" && "bg-[color-mix(in_srgb,var(--red)_14%,var(--surface))] text-[var(--red)]",
                t.kind === "info" && "bg-[var(--glass)] text-[var(--text)]",
              )}
            >
              {t.kind === "ok" ? <Check size={16} /> : t.kind === "err" ? <AlertCircle size={16} /> : <Sparkles size={16} />}
              <span>{t.message}</span>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </Ctx.Provider>
  );
}

export function useToast() {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("useToast outside provider");
  return ctx;
}
