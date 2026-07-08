import { motion, type HTMLMotionProps } from "framer-motion";
import { cn } from "@/lib/utils";

const variants = {
  primary: "bg-[var(--accent)] text-white hover:bg-[var(--accent-hover)]",
  secondary: "bg-[var(--surface-2)] text-[var(--text)] hover:brightness-[0.97]",
  outline:
    "bg-transparent text-[var(--accent)] ring-1 ring-inset ring-[var(--accent)] hover:bg-[var(--accent-soft)]",
  quiet: "bg-transparent text-[var(--accent)] hover:bg-[var(--surface-2)]",
  danger: "bg-[color-mix(in_srgb,var(--red)_10%,transparent)] text-[var(--red)] hover:bg-[color-mix(in_srgb,var(--red)_16%,transparent)]",
  ghost: "bg-transparent text-[var(--text)]",
};

const sizes = {
  sm: "min-h-9 px-4 text-[15px]",
  md: "min-h-11 px-6 text-[17px]",
  lg: "min-h-[48px] px-7 text-[17px]",
};

type Props = HTMLMotionProps<"button"> & {
  variant?: keyof typeof variants;
  size?: keyof typeof sizes;
  block?: boolean;
};

export function Button({
  className,
  variant = "primary",
  size = "md",
  block,
  children,
  ...props
}: Props) {
  return (
    <motion.button
      whileTap={{ scale: 0.97 }}
      transition={{ duration: 0.15, ease: [0.25, 0.1, 0.25, 1] }}
      className={cn(
        "inline-flex items-center justify-center gap-2 rounded-[980px] font-semibold tracking-[-0.014em] transition-[background-color,filter] duration-150 disabled:pointer-events-none disabled:opacity-50",
        variants[variant],
        sizes[size],
        block && "w-full",
        className,
      )}
      {...props}
    >
      {children}
    </motion.button>
  );
}
