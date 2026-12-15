import { PublicShell } from "@/components/PublicShell";

export default function NotFoundPage() {
  return (
    <PublicShell>
      <div className="py-16 text-center">
        <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-[#64816D]">404</p>
        <h1 className="mt-2 font-display text-3xl font-bold text-[#183B27]">Page not found</h1>
        <p className="mx-auto mt-3 max-w-md text-sm leading-relaxed text-[#53665A]">
          The page you are looking for may have moved or no longer exists. Try searching the
          marketplace instead.
        </p>
        <a
          href="/search"
          className="mt-6 inline-block rounded-full bg-[#047857] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#065F46]"
        >
          Browse products
        </a>
      </div>
    </PublicShell>
  );
}
