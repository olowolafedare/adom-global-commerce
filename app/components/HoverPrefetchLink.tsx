"use client";

import { useState, type ComponentProps } from "react";
import Link from "next/link";

/**
 * A Link that prefetches when someone points at, touches or focuses it, instead
 * of when it scrolls into view. For product grids, where prefetching every
 * visible card costs a server request each.
 */
export function HoverPrefetchLink(props: Omit<ComponentProps<typeof Link>, "prefetch">) {
  const [active, setActive] = useState(false);
  return (
    <Link
      {...props}
      prefetch={active ? null : false}
      onPointerEnter={() => setActive(true)}
      onFocus={() => setActive(true)}
    />
  );
}
