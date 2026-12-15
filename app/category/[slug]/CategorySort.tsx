"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";

const SORT_OPTIONS = ["newest", "low", "high", "rating"] as const;

export function CategorySort({ sort }: { sort: string }) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  return (
    <select
      id="sort"
      name="sort"
      defaultValue={SORT_OPTIONS.includes(sort as (typeof SORT_OPTIONS)[number]) ? sort : "newest"}
      onChange={(e) => {
        const next = new URLSearchParams(searchParams.toString());
        next.set("sort", e.target.value);
        next.delete("page");
        router.push(`${pathname}?${next.toString()}`);
      }}
      className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
    >
      <option value="newest">Newest</option>
      <option value="low">Price: low to high</option>
      <option value="high">Price: high to low</option>
      <option value="rating">Top rated</option>
    </select>
  );
}
