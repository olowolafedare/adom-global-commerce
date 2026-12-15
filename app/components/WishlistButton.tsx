"use client";

import { useCallback, useEffect, useState } from "react";
import { Heart } from "lucide-react";

import { cn } from "@/lib/utils";
import { requestAuth } from "./AuthModal";

const PENDING_KEY = "adom.pendingWishlist";

let cachedIds: string[] | null = null;
let cachedPromise: Promise<string[] | null> | null = null;

function loadIds(force = false): Promise<string[] | null> {
  if (!force && cachedIds) return Promise.resolve(cachedIds);
  if (!force && cachedPromise) return cachedPromise;
  cachedPromise = fetch("/api/wishlist", { credentials: "same-origin" })
    .then(async (res) => {
      if (res.status === 401) {
        cachedIds = [];
        return null;
      }
      if (!res.ok) return cachedIds ?? [];
      const data = await res.json().catch(() => null);
      cachedIds = Array.isArray(data?.productIds) ? data.productIds : [];
      return cachedIds;
    })
    .catch(() => cachedIds ?? []);
  return cachedPromise;
}

function readPending(): string | null {
  try {
    return sessionStorage.getItem(PENDING_KEY);
  } catch {
    return null;
  }
}

function writePending(productId: string | null) {
  try {
    if (productId) sessionStorage.setItem(PENDING_KEY, productId);
    else sessionStorage.removeItem(PENDING_KEY);
  } catch {
    /* storage unavailable */
  }
}

export function WishlistButton({ productId }: { productId: string }) {
  const [saved, setSaved] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let cancelled = false;
    loadIds().then(async (ids) => {
      if (cancelled || !ids) return;
      if (ids.includes(productId)) setSaved(true);
      const pending = readPending();
      if (pending && pending === productId && !ids.includes(productId)) {
        writePending(null);
        const res = await fetch("/api/wishlist/add", {
          method: "POST",
          credentials: "same-origin",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ productId: pending }),
        }).catch(() => null);
        if (res?.ok) {
          cachedIds = [...ids, pending];
          setSaved(true);
        } else if (res?.status === 401) {
          writePending(pending);
        }
      }
    });
    return () => {
      cancelled = true;
    };
  }, [productId]);

  const toggle = useCallback(async () => {
    if (busy) return;
    setBusy(true);
    try {
      if (saved) {
        const res = await fetch("/api/wishlist/remove", {
          method: "POST",
          credentials: "same-origin",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ productId }),
        });
        if (res.status === 401) {
          loadIds(true);
          requestAuth();
          return;
        }
        if (res.ok) {
          cachedIds = (cachedIds ?? []).filter((id) => id !== productId);
          setSaved(false);
        }
      } else {
        const res = await fetch("/api/wishlist/add", {
          method: "POST",
          credentials: "same-origin",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ productId }),
        });
        if (res.status === 401) {
          writePending(productId);
          requestAuth();
          return;
        }
        if (res.ok) {
          cachedIds = [...(cachedIds ?? []), productId];
          setSaved(true);
        }
      }
    } catch {
      /* keep current state on network failure */
    } finally {
      setBusy(false);
    }
  }, [busy, productId, saved]);

  return (
    <button
      type="button"
      onClick={toggle}
      disabled={busy}
      aria-pressed={saved}
      aria-label={saved ? "Remove from wishlist" : "Save to wishlist"}
      title={saved ? "Remove from wishlist" : "Save to wishlist"}
      className="absolute right-3 top-3 z-10 grid size-9 place-items-center rounded-full bg-white/90 shadow-sm backdrop-blur transition hover:scale-105 disabled:opacity-60"
    >
      <Heart
        className={cn("size-[18px] transition", saved ? "fill-[#047857] text-[#047857]" : "text-[#53665A]")}
        aria-hidden="true"
      />
    </button>
  );
}
