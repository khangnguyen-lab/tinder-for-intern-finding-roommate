import { motion } from "framer-motion";
import { cn } from "@/lib/utils";

/** 21st-style Framer Motion switch (Aceternity-inspired liquid thumb). */
export function MotionSwitch({
  checked,
  onCheckedChange,
  label,
}: {
  checked: boolean;
  onCheckedChange: (v: boolean) => void;
  label?: string;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onCheckedChange(!checked)}
      className="relative h-[31px] w-[51px] shrink-0 rounded-full p-[2px] outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
      style={{ background: checked ? "var(--accent)" : "var(--surface-3)" }}
    >
      <motion.span
        layout
        transition={{ type: "spring", stiffness: 500, damping: 30 }}
        className={cn("block h-[27px] w-[27px] rounded-full bg-white shadow-sm", checked ? "ml-auto" : "ml-0")}
      />
    </button>
  );
}
