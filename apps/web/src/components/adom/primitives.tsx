import { animate, motion, useInView, useReducedMotion } from "framer-motion";
import { useEffect, useRef, useState, type ReactNode } from "react";

import { cn } from "@/lib/utils";

export const softEase = [0.22, 0.61, 0.36, 1] as const;

export function Reveal({
  children,
  className,
  delay = 0,
  y = 26,
}: {
  children: ReactNode;
  className?: string;
  delay?: number;
  y?: number;
}) {
  const reduce = useReducedMotion();
  return (
    <motion.div
      className={className}
      initial={reduce ? false : { opacity: 0, y }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-80px" }}
      transition={{ duration: 0.7, ease: softEase, delay }}
    >
      {children}
    </motion.div>
  );
}

export function Eyebrow({
  children,
  className,
  tone = "dark",
}: {
  children: ReactNode;
  className?: string;
  tone?: "dark" | "light";
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-2.5 text-[12px] font-semibold uppercase tracking-[0.3em]",
        tone === "dark" ? "text-[#FDE047]" : "text-slate-600",
        className,
      )}
    >
      <span className="relative flex size-1.5">
        <span className="absolute inline-flex size-full animate-ping rounded-full bg-current opacity-60" />
        <span className="relative inline-flex size-1.5 rounded-full bg-current" />
      </span>
      {children}
    </span>
  );
}

export function Counter({
  value,
  suffix = "",
  prefix = "",
  decimals = 0,
}: {
  value: number;
  suffix?: string;
  prefix?: string;
  decimals?: number;
}) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true, margin: "-60px" });
  const reduce = useReducedMotion();
  const [display, setDisplay] = useState(reduce ? value : 0);

  useEffect(() => {
    if (!inView) return;
    if (reduce) {
      setDisplay(value);
      return;
    }
    const controls = animate(0, value, {
      duration: 1.5,
      ease: [0.16, 1, 0.3, 1],
      onUpdate: (latest) => setDisplay(latest),
    });
    return () => controls.stop();
  }, [inView, reduce, value]);

  return (
    <span ref={ref}>
      {prefix}
      {display.toLocaleString("en-US", {
        minimumFractionDigits: decimals,
        maximumFractionDigits: decimals,
      })}
      {suffix}
    </span>
  );
}

export function Marquee({
  items,
  className,
  itemClassName,
  duration = 42,
}: {
  items: string[];
  className?: string;
  itemClassName?: string;
  duration?: number;
}) {
  const track = [...items, ...items];
  return (
    <div className={cn("adom-ticker-mask overflow-hidden", className)}>
      <div
        className="adom-marquee flex w-max items-center"
        style={{ animationDuration: `${duration}s` }}
      >
        {track.map((item, index) => (
          <span
            key={`${item}-${index}`}
            className={cn(
              "flex shrink-0 items-center gap-6 px-6 text-[15px] font-medium tracking-tight",
              itemClassName,
            )}
            aria-hidden={index >= items.length}
          >
            {item}
            <span className="size-1 rounded-full bg-current opacity-30" />
          </span>
        ))}
      </div>
    </div>
  );
}

export function AdomMark({
  className,
  tone = "light",
  compact = false,
}: {
  className?: string;
  tone?: "light" | "dark";
  compact?: boolean;
}) {
  return (
    <span className={cn("inline-flex items-center gap-2.5", className)}>
      <span
        className={cn(
          "grid size-9 shrink-0 place-items-center rounded-[11px] ring-1",
          tone === "dark"
            ? "bg-[#FDE047] text-[#0F172A] ring-black/5"
            : "bg-[#047857] text-[#FDE047] ring-white/10",
        )}
      >
        <svg viewBox="0 0 24 24" fill="none" className="size-[19px]" aria-hidden="true">
          <path
            d="M3.5 18.5 9 8.6l4.1 6.4 2.9-4.4 4.5 7.9"
            stroke="currentColor"
            strokeWidth="2.1"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <circle cx="17.2" cy="5.6" r="2.1" fill="currentColor" />
        </svg>
      </span>
      {!compact && (
        <span
          className={cn(
            "font-display text-[23px] font-semibold leading-none tracking-[-0.055em]",
            tone === "dark" ? "text-[#0F172A]" : "text-[#F8FAFC]",
          )}
        >
          adom
          <span className="text-[#FACC15]">.</span>
        </span>
      )}
    </span>
  );
}

/** Official four-colour Google "G". */
export function GoogleMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 48 48" className={cn("size-[18px]", className)} aria-hidden="true">
      <path
        fill="#EA4335"
        d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5Z"
      />
      <path
        fill="#4285F4"
        d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65Z"
      />
      <path
        fill="#FBBC05"
        d="M10.53 28.59a14.5 14.5 0 0 1 0-9.18l-7.97-6.19a24 24 0 0 0 0 21.56l7.97-6.19Z"
      />
      <path
        fill="#34A853"
        d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.9l-7.97 6.18C6.51 42.62 14.62 48 24 48Z"
      />
    </svg>
  );
}

export function StarRating({ rating, reviews }: { rating: number; reviews?: number }) {
  return (
    <span className="inline-flex items-center gap-1 text-[13px] font-medium">
      <svg viewBox="0 0 20 20" className="size-3 text-[#E1B33B]" fill="currentColor" aria-hidden="true">
        <path d="M10 1.7l2.47 5.01 5.53.8-4 3.9.94 5.5L10 14.32l-4.94 2.6.94-5.51-4-3.9 5.53-.8L10 1.7Z" />
      </svg>
      {rating.toFixed(1)}
      {typeof reviews === "number" && (
        <span className="text-current/45">({reviews})</span>
      )}
    </span>
  );
}
