// Route ID helpers.

const ID_RE = /^[a-z0-9]{20,}$/i;

/**
 * Accepts either a raw Convex ID or a "slug-id" route segment and returns
 * the trailing Convex ID when it looks like one, else null.
 */
export function idFromSlug(seg: string): string | null {
  const tail = seg.includes("-") ? seg.slice(seg.lastIndexOf("-") + 1) : seg;
  return ID_RE.test(tail) ? tail : null;
}
