import { motion } from "framer-motion";
import { cn } from "@/lib/utils";

/**
 * 1. Live "Oven Hot / Baked Today" steam badge (lightweight animated vector micro-animation)
 */
export function OvenHotBadge({
  label = "Baked Today",
  className = "",
}: {
  label?: string;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full bg-[#2D6A4F]/95 px-2.5 py-1 text-[0.62rem] font-semibold tracking-wide text-[#FAF6F0] shadow-xs backdrop-blur-xs",
        className,
      )}
    >
      <svg viewBox="0 0 18 14" className="h-3 w-3.5 overflow-visible" fill="none" aria-hidden="true">
        <path
          d="M4 11 C3 8, 5 6, 4 3"
          stroke="currentColor"
          strokeWidth="1.4"
          strokeLinecap="round"
          className="animate-steam-1"
        />
        <path
          d="M9 11 C8 7, 10 5, 9 2"
          stroke="currentColor"
          strokeWidth="1.4"
          strokeLinecap="round"
          className="animate-steam-2"
        />
        <path
          d="M14 11 C13 8, 15 6, 14 3"
          stroke="currentColor"
          strokeWidth="1.4"
          strokeLinecap="round"
          className="animate-steam-3"
        />
      </svg>
      <span>{label}</span>
    </span>
  );
}

/**
 * 2. Spring-animated pastry box folding micro-interaction icon
 */
export function PastryBoxFoldIcon({ active = false }: { active?: boolean }) {
  return (
    <motion.svg
      viewBox="0 0 24 24"
      className="size-4"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      animate={active ? { scale: [1, 1.25, 0.94, 1], rotate: [0, -6, 4, 0] } : { scale: 1, rotate: 0 }}
      transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
      aria-hidden="true"
    >
      <path d="M4 10l8-5 8 5v8a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-8z" />
      <path d="M4 10l8 4 8-4" />
      <motion.path
        d="M12 14v6"
        animate={active ? { pathLength: [0.3, 1] } : { pathLength: 1 }}
        transition={{ duration: 0.35 }}
      />
    </motion.svg>
  );
}

/**
 * 3. Minimal Rolling-Pin Flour Dust Skeleton Loader
 */
export function RollingPinLoader({ label = "Dusting flour & warming the oven…" }: { label?: string }) {
  return (
    <div className="flex flex-col items-center justify-center gap-4 py-14 text-center">
      <div className="relative h-10 w-28 overflow-hidden">
        <div className="absolute bottom-2 inset-x-0 h-[2px] rounded-full bg-[#E5D9CB]" />
        <div className="animate-pin-roll absolute bottom-2.5 left-1/2 -ml-8 flex items-center gap-0.5">
          <span className="h-1.5 w-3 rounded-full bg-[#6E5648]" />
          <span className="h-4 w-10 rounded-md border border-[#1D120C]/20 bg-[#C68343] shadow-xs" />
          <span className="h-1.5 w-3 rounded-full bg-[#6E5648]" />
        </div>
      </div>
      <p className="font-display text-lg italic text-[#6E5648] dark:text-[#BCA89B]">{label}</p>
    </div>
  );
}
