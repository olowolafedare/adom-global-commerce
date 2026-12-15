"use client";

import { useEffect } from "react";

export default function ErrorPage({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <main className="flex min-h-[60vh] items-center justify-center px-4 py-16">
      <div className="max-w-md text-center">
        <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-[#64816D]">Something went wrong</p>
        <h1 className="mt-2 font-display text-3xl font-bold text-[#183B27]">This page couldn’t load</h1>
        <p className="mt-3 text-sm leading-relaxed text-[#53665A]">
          A server error occurred while loading this page. Please try again — if the problem
          continues, return to the homepage.
        </p>
        {error.digest ? <p className="mt-2 text-xs text-[#91A096]">Error reference: {error.digest}</p> : null}
        <div className="mt-6 flex items-center justify-center gap-3">
          <button
            type="button"
            onClick={reset}
            className="rounded-full bg-[#047857] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#065F46]"
          >
            Try again
          </button>
          <a
            href="/"
            className="rounded-full border border-[#DCE4D9] bg-white px-5 py-2.5 text-sm font-semibold text-[#183B27] transition hover:bg-[#EAF2E8]"
          >
            Go to homepage
          </a>
        </div>
      </div>
    </main>
  );
}
