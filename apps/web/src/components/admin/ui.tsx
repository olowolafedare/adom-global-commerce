import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

const STATUS_TONES: Record<string, string> = {
  placed: "bg-[#FEF3C7] text-[#92400E]",
  confirmed: "bg-[#DBEAFE] text-[#1D4ED8]",
  packed: "bg-[#E0E7FF] text-[#4338CA]",
  shipped: "bg-[#CFFAFE] text-[#0E7490]",
  delivered: "bg-[#D1FAE5] text-[#047857]",
  cancelled: "bg-[#FEE2E2] text-[#B42225]",
  active: "bg-[#D1FAE5] text-[#047857]",
  draft: "bg-slate-100 text-slate-600",
};

export function StatusPill({ status }: { status: string }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-[11px] font-semibold uppercase tracking-[0.08em]",
        STATUS_TONES[status] ?? "bg-slate-100 text-slate-600",
      )}
    >
      <span className="size-1.5 rounded-full bg-current opacity-70" />
      {status.replace(/_/g, " ")}
    </span>
  );
}

export function Panel({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <section
      className={cn(
        "rounded-3xl border border-[#047857]/10 bg-white p-5 shadow-sm sm:p-6",
        className,
      )}
    >
      {children}
    </section>
  );
}

export function EmptyState({
  icon: Icon,
  title,
  body,
  action,
}: {
  icon: LucideIcon;
  title: string;
  body: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center px-4 py-10 text-center sm:py-12">
      <div className="grid size-14 place-items-center rounded-full border border-dashed border-[#047857]/25 text-slate-400">
        <Icon className="size-6" />
      </div>
      <h3 className="mt-4 font-medium text-[#0F172A]">{title}</h3>
      <p className="mt-1 max-w-sm text-sm leading-relaxed text-slate-600">{body}</p>
      {action ? <div className="mt-5">{action}</div> : null}
    </div>
  );
}

export function TableSkeleton({ rows = 5 }: { rows?: number }) {
  return (
    <div className="mt-4 animate-pulse overflow-hidden rounded-3xl border border-[#047857]/10 bg-white shadow-sm">
      <div className="h-10 border-b border-[#047857]/10 bg-[#F8FAFC]" />
      {Array.from({ length: rows }).map((_, index) => (
        <div
          key={index}
          className="flex items-center gap-4 border-b border-[#047857]/6 px-5 py-4 last:border-b-0"
        >
          <div className="size-9 rounded-xl bg-slate-100" />
          <div className="min-w-0 flex-1 space-y-2">
            <div className="h-3 w-1/3 rounded-full bg-slate-100" />
            <div className="h-3 w-1/2 rounded-full bg-slate-100" />
          </div>
          <div className="hidden h-3 w-20 rounded-full bg-slate-100 sm:block" />
          <div className="h-8 w-24 rounded-full bg-slate-100" />
        </div>
      ))}
    </div>
  );
}
