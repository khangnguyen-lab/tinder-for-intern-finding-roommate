import { LayoutGroup, motion } from "framer-motion";
import { cn } from "@/lib/utils";

/** 21st-style animated tab pill with shared layoutId. */
export function AnimatedTabs({
  tabs,
  value,
  onChange,
  layoutId = "tabs",
}: {
  tabs: { id: string; label: string }[];
  value: string;
  onChange: (id: string) => void;
  layoutId?: string;
}) {
  return (
    <LayoutGroup id={layoutId}>
      <div className="inline-flex rounded-[980px] bg-[var(--surface-2)] p-1">
        {tabs.map((t) => {
          const on = t.id === value;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => onChange(t.id)}
              className={cn(
                "relative rounded-[980px] px-3.5 py-2 text-[13px] font-semibold transition-colors",
                on ? "text-[var(--text)]" : "text-[var(--text-2)] hover:text-[var(--text)]",
              )}
            >
              {on && (
                <motion.span
                  layoutId={`${layoutId}-pill`}
                  className="absolute inset-0 rounded-[980px] bg-[var(--surface)] shadow-sm"
                  transition={{ type: "spring", stiffness: 420, damping: 32 }}
                />
              )}
              <span className="relative z-10">{t.label}</span>
            </button>
          );
        })}
      </div>
    </LayoutGroup>
  );
}
