import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowRight,
  Check,
  Loader2,
  MapPin,
  Minus,
  Plus,
  ShoppingBag,
  Trash2,
  Truck,
  X,
} from "lucide-react";

import { useAdom } from "@/context/adom";
import { FREE_DELIVERY_FROM, formatNaira } from "@/lib/catalog";
import { ApiError } from "@/lib/api";
import { cn } from "@/lib/utils";
import { softEase } from "./primitives";
import { ProductArt } from "./ProductArt";

const fieldClass =
  "w-full rounded-xl border border-[#047857]/12 bg-white px-3.5 py-3 text-[15px] text-[#0F172A] outline-none transition placeholder:text-slate-500 focus:border-[#047857]/40 focus:ring-4 focus:ring-[#047857]/8";

export function CartDrawer() {
  const {
    cartOpen,
    setCartOpen,
    cartLines,
    cartCount,
    subtotal,
    deliveryFee,
    total,
    setQty,
    removeLine,
    placeOrder,
    lastOrder,
    user,
    openAuth,
  } = useAdom();

  const [address, setAddress] = useState("");
  const [city, setCity] = useState("");
  const [phone, setPhone] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const close = () => setCartOpen(false);

  useEffect(() => {
    if (!cartOpen) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") close();
    };
    document.addEventListener("keydown", onKey);
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = previous;
    };
  }, [cartOpen]);

  const submit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);
    if (!user) {
      close();
      openAuth("signin");
      return;
    }
    setBusy(true);
    try {
      await placeOrder({ address: address.trim(), city: city.trim(), phone: phone.trim() });
    } catch (cause) {
      setError(
        cause instanceof ApiError ? cause.message : cause instanceof Error ? cause.message : "Could not place the order.",
      );
    } finally {
      setBusy(false);
    }
  };

  const remaining = Math.max(0, FREE_DELIVERY_FROM - subtotal);
  const progress = Math.min(100, (subtotal / FREE_DELIVERY_FROM) * 100);
  const justOrdered = lastOrder && cartLines.length === 0;

  const drawer = (
    <div className={cn("fixed inset-0 z-[80]", !cartOpen && "pointer-events-none")}>
      <button
        type="button"
        aria-label="Close cart"
        tabIndex={cartOpen ? 0 : -1}
        onClick={close}
        className={cn(
          "absolute inset-0 h-full w-full cursor-default bg-[#0F172A]/55 backdrop-blur-[3px] transition-opacity duration-300 ease-out",
          cartOpen ? "pointer-events-auto opacity-100" : "pointer-events-none opacity-0",
        )}
      />

      <AnimatePresence>
        {cartOpen && (
          <motion.aside
            role="dialog"
            aria-modal="true"
            aria-label="Your cart"
            initial={{ x: "104%" }}
            animate={{ x: 0 }}
            exit={{ x: "104%" }}
            transition={{ type: "spring", stiffness: 330, damping: 36, mass: 0.9 }}
            className="absolute right-0 top-0 flex h-full w-full max-w-[440px] flex-col overflow-hidden bg-[#F8FAFC] text-[#0F172A] shadow-[-30px_0_80px_-40px_rgba(5,19,15,0.6)] sm:rounded-l-[26px]"
          >
            <header className="flex items-start justify-between gap-4 border-b border-[#047857]/10 px-6 py-5">
              <div>
                <p className="text-[12.5px] font-semibold uppercase tracking-[0.24em] text-slate-500">
                  Your pack
                </p>
                <h2 className="mt-1 font-display text-[24px] font-medium tracking-[-0.03em]">
                  {justOrdered ? "Order placed" : `${cartCount} ${cartCount === 1 ? "item" : "items"}`}
                </h2>
              </div>
              <button
                type="button"
                onClick={close}
                aria-label="Close cart"
                className="grid size-9 place-items-center rounded-full border border-[#047857]/10 bg-white/70 text-slate-600 transition hover:bg-white hover:text-[#0F172A]"
              >
                <X className="size-4" />
              </button>
            </header>

            {justOrdered ? (
              <div className="flex flex-1 flex-col items-center justify-center px-7 text-center">
                <motion.span
                  initial={{ scale: 0.6, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  transition={{ type: "spring", stiffness: 220, damping: 16 }}
                  className="grid size-16 place-items-center rounded-full bg-[#047857] text-[#FDE047]"
                >
                  <Check className="size-7" />
                </motion.span>
                <h3 className="mt-5 font-display text-2xl font-medium tracking-[-0.03em]">
                  We&apos;ve got it from here.
                </h3>
                <p className="mt-2 max-w-[280px] text-[15.5px] leading-relaxed text-slate-600">
                  Order <span className="font-semibold text-[#0F172A]">{lastOrder.ref}</span> is with
                  our seller network. A rider near you will pick it up shortly.
                </p>
                <div className="mt-6 w-full space-y-2 rounded-2xl border border-[#047857]/10 bg-white/60 p-4 text-left text-[15px]">
                  {lastOrder.items.map((item) => (
                    <div key={item.id} className="flex items-center justify-between gap-3">
                      <span className="truncate text-slate-700">
                        {item.qty} × {item.name}
                      </span>
                      <span className="shrink-0 font-semibold">{formatNaira(item.lineTotal)}</span>
                    </div>
                  ))}
                  <div className="flex items-center justify-between border-t border-[#047857]/10 pt-2 font-semibold">
                    <span>Paid on delivery</span>
                    <span>{formatNaira(lastOrder.total)}</span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={close}
                  className="mt-6 flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#047857] text-[15px] font-semibold text-[#F8FAFC] transition hover:bg-[#065F46]"
                >
                  Keep exploring
                  <ArrowRight className="size-4" />
                </button>
              </div>
            ) : cartLines.length === 0 ? (
              <div className="flex flex-1 flex-col items-center justify-center px-8 text-center">
                <span className="grid size-16 place-items-center rounded-full border border-dashed border-[#047857]/25 text-slate-500">
                  <ShoppingBag className="size-6" />
                </span>
                <h3 className="mt-5 font-display text-xl font-medium tracking-[-0.02em]">
                  Nothing packed yet
                </h3>
                <p className="mt-2 max-w-[240px] text-[15.5px] leading-relaxed text-slate-600">
                  Browse the catalogue and add what you need. Riders are standing by.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    close();
                    document.getElementById("catalogue")?.scrollIntoView({ behavior: "smooth" });
                  }}
                  className="mt-6 flex h-11 items-center gap-2 rounded-xl bg-[#047857] px-5 text-[15px] font-semibold text-[#F8FAFC] transition hover:bg-[#065F46]"
                >
                  Browse the market
                  <ArrowRight className="size-4" />
                </button>
              </div>
            ) : (
              <>
                <div className="flex-1 overflow-y-auto px-6 py-4">
                  <div className="mb-4 rounded-xl bg-[#ECFDF5] px-3.5 py-3">
                    <div className="flex items-center justify-between text-[14px] font-medium text-slate-700">
                      <span className="flex items-center gap-1.5">
                        <Truck className="size-3.5" />
                        {remaining > 0
                          ? `${formatNaira(remaining)} away from free delivery`
                          : "Free delivery unlocked"}
                      </span>
                      <span>{Math.round(progress)}%</span>
                    </div>
                    <div className="mt-2 h-1 overflow-hidden rounded-full bg-[#047857]/10">
                      <motion.div
                        className="h-full rounded-full bg-[#047857]"
                        initial={{ width: 0 }}
                        animate={{ width: `${progress}%` }}
                        transition={{ duration: 0.6, ease: softEase }}
                      />
                    </div>
                  </div>

                  <ul className="space-y-3">
                    <AnimatePresence initial={false}>
                      {cartLines.map(({ product, qty }) => (
                        <motion.li
                          key={product.id}
                          layout
                          initial={{ opacity: 0, y: 10 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, x: 24, height: 0, marginBottom: 0 }}
                          transition={{ duration: 0.25, ease: softEase }}
                          className="flex gap-3 rounded-2xl border border-[#047857]/10 bg-white/70 p-2.5"
                        >
                          <ProductArt
                            product={product}
                            className="size-[72px] shrink-0 rounded-xl"
                            iconClassName="size-7"
                          />
                          <div className="min-w-0 flex-1">
                            <div className="flex items-start justify-between gap-2">
                              <div className="min-w-0">
                                <p className="truncate text-[15px] font-semibold">{product.name}</p>
                                <p className="mt-0.5 truncate text-[14px] text-slate-500">
                                  {product.seller} · {product.location}
                                </p>
                              </div>
                              <button
                                type="button"
                                onClick={() => removeLine(product.id)}
                                aria-label={`Remove ${product.name}`}
                                className="grid size-7 shrink-0 place-items-center rounded-lg text-slate-500 transition hover:bg-[#B42225]/8 hover:text-[#B42225]"
                              >
                                <Trash2 className="size-3.5" />
                              </button>
                            </div>
                            <div className="mt-2.5 flex items-center justify-between">
                              <div className="flex items-center gap-1 rounded-lg border border-[#047857]/12 bg-white p-0.5">
                                <button
                                  type="button"
                                  onClick={() => setQty(product.id, qty - 1)}
                                  aria-label={`Decrease ${product.name}`}
                                  className="grid size-6 place-items-center rounded-md text-slate-600 transition hover:bg-[#047857]/5"
                                >
                                  <Minus className="size-3" />
                                </button>
                                <span className="min-w-5 text-center text-[14px] font-semibold">{qty}</span>
                                <button
                                  type="button"
                                  onClick={() => setQty(product.id, qty + 1)}
                                  aria-label={`Increase ${product.name}`}
                                  className="grid size-6 place-items-center rounded-md text-slate-600 transition hover:bg-[#047857]/5"
                                >
                                  <Plus className="size-3" />
                                </button>
                              </div>
                              <span className="text-[15px] font-semibold">
                                {formatNaira(product.price * qty)}
                              </span>
                            </div>
                          </div>
                        </motion.li>
                      ))}
                    </AnimatePresence>
                  </ul>
                </div>

                <footer className="border-t border-[#047857]/10 bg-[#F8FAFC] px-6 pb-[max(1.5rem,env(safe-area-inset-bottom))] pt-4">
                  <div className="space-y-1.5 text-[15px]">
                    <div className="flex justify-between text-slate-600">
                      <span>Subtotal</span>
                      <span>{formatNaira(subtotal)}</span>
                    </div>
                    <div className="flex justify-between text-slate-600">
                      <span>Delivery</span>
                      <span>{deliveryFee === 0 ? "Free" : formatNaira(deliveryFee)}</span>
                    </div>
                    <div className="flex justify-between border-t border-[#047857]/10 pt-2 text-[17px] font-semibold">
                      <span>Total</span>
                      <span>{formatNaira(total)}</span>
                    </div>
                  </div>

                  <form onSubmit={submit} className="mt-4 space-y-2">
                    {user ? (
                      <>
                        <label className="relative block">
                          <span className="sr-only">Delivery address</span>
                          <MapPin className="pointer-events-none absolute left-3.5 top-3.5 size-3.5 text-slate-500" />
                          <input
                            value={address}
                            onChange={(event) => setAddress(event.target.value)}
                            placeholder="Street, area, landmark"
                            required
                            minLength={8}
                            className={cn(fieldClass, "pl-9")}
                          />
                        </label>
                        <div className="grid grid-cols-2 gap-2">
                          <input
                            value={city}
                            onChange={(event) => setCity(event.target.value)}
                            placeholder="City"
                            autoComplete="address-level2"
                            required
                            className={fieldClass}
                          />
                          <input
                            value={phone}
                            onChange={(event) => setPhone(event.target.value)}
                            placeholder="Phone"
                            inputMode="tel"
                            autoComplete="tel"
                            className={fieldClass}
                          />
                        </div>
                      </>
                    ) : (
                      <p className="rounded-xl border border-[#047857]/10 bg-white/60 px-3.5 py-2.5 text-[14px] leading-relaxed text-slate-600">
                        Sign in with Google or email to place this order — your pack stays saved.
                      </p>
                    )}

                    {error && (
                      <p role="alert" className="text-[14px] leading-relaxed text-[#B42225]">
                        {error}
                      </p>
                    )}

                    <button
                      type="submit"
                      disabled={busy}
                      className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#047857] text-[16px] font-semibold text-[#F8FAFC] transition hover:bg-[#065F46] active:scale-[0.995] disabled:opacity-60"
                    >
                      {busy ? (
                        <Loader2 className="size-4 animate-spin" />
                      ) : user ? (
                        <>
                          Place order · {formatNaira(total)}
                          <ArrowRight className="size-4" />
                        </>
                      ) : (
                        <>
                          Sign in to checkout
                          <ArrowRight className="size-4" />
                        </>
                      )}
                    </button>
                    <p className="text-center text-[13px] text-slate-500">
                      Pay on delivery · Buyer protection on every order
                    </p>
                  </form>
                </footer>
              </>
            )}
          </motion.aside>
        )}
      </AnimatePresence>
    </div>
  );

  return createPortal(drawer, document.body);
}
