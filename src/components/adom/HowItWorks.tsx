import { useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  ArrowUpRight,
  Bike,
  Check,
  ChevronRight,
  Clock,
  MapPin,
  Package,
  ShoppingBag,
  Star,
  Store,
  TrendingUp,
} from "lucide-react";

import { PRODUCT_MAP } from "@/lib/catalog";
import { Eyebrow, softEase } from "./primitives";
import { ProductArt } from "./ProductArt";

const STEPS = [
  {
    id: "buy",
    index: "01",
    label: "Buy",
    title: "Shop a market you can trust.",
    description:
      "Verified sellers, real ratings and transparent prices. Add to your pack, choose express or scheduled delivery, and pay on arrival if you prefer.",
    panel: "buy",
  },
  {
    id: "sell",
    index: "02",
    label: "Sell",
    title: "A storefront that works nights.",
    description:
      "List in minutes, manage stock, and watch orders and revenue update live. Adom handles discovery, checkout and the rider hand-off.",
    panel: "sell",
  },
  {
    id: "ride",
    index: "03",
    label: "Deliver",
    title: "Earn on the routes you already know.",
    description:
      "Go online, accept nearby pickups and track every naira. Same-day settlement into your Xedruo wallet, no paperwork.",
    panel: "ride",
  },
] as const;

export function HowItWorks() {
  const [active, setActive] = useState<(typeof STEPS)[number]["id"]>("buy");
  const reduce = useReducedMotion();
  const current = STEPS.find((step) => step.id === active)!;

  return (
    <section id="how" className="relative overflow-hidden bg-[#047857] py-20 text-[#F8FAFC] sm:py-24">
      <div className="adom-columns pointer-events-none absolute inset-0 opacity-60" aria-hidden="true" />
      <div
        className="pointer-events-none absolute -right-40 top-10 size-[34rem] rounded-full bg-[radial-gradient(circle,rgba(34,197,94,0.16),transparent_65%)] blur-3xl"
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute -left-32 bottom-0 size-[26rem] rounded-full bg-[radial-gradient(circle,rgba(250,204,21,0.12),transparent_65%)] blur-3xl"
        aria-hidden="true"
      />

      <div className="relative mx-auto max-w-[1240px] px-6 sm:px-10">
        <div className="max-w-2xl">
          <Eyebrow>How it works</Eyebrow>
          <h2 className="mt-5 font-display text-[clamp(2.2rem,4.7vw,3.7rem)] font-normal leading-[1.02] tracking-[-0.032em]">
            One trail from the shelf
            <br className="hidden sm:block" /> to <span className="text-[#FDE047]">your door.</span>
          </h2>
          <p className="mt-4 max-w-[52ch] text-[16px] leading-relaxed text-[#F8FAFC]/70">
            The same account buys, sells and delivers. Switch roles whenever your day changes.
          </p>
        </div>

        <div className="mt-12 grid gap-8 lg:grid-cols-[0.86fr_1.14fr] lg:gap-14">
          <div role="tablist" aria-label="Choose a role" className="flex flex-col">
            {STEPS.map((step) => {
              const isActive = step.id === active;
              return (
                <button
                  key={step.id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => setActive(step.id)}
                  className="group border-t border-white/10 py-5 text-left last:border-b"
                >
                  <div className="flex items-start gap-4">
                    <span
                      className={`mt-0.5 text-[12px] font-semibold tracking-[0.2em] transition-colors ${
                        isActive ? "text-[#FDE047]" : "text-[#F8FAFC]/50"
                      }`}
                    >
                      {step.index}
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-3">
                        <h3
                          className={`font-display text-[21px] font-medium tracking-[-0.02em] transition-colors sm:text-[23px] ${
                            isActive ? "text-[#F8FAFC]" : "text-[#F8FAFC]/65 group-hover:text-[#F8FAFC]/90"
                          }`}
                        >
                          {step.title}
                        </h3>
                        <ChevronRight
                          className={`size-4 shrink-0 transition ${
                            isActive
                              ? "rotate-90 text-[#FDE047]"
                              : "text-[#F8FAFC]/20 group-hover:text-[#F8FAFC]/75"
                          }`}
                        />
                      </div>
                      <AnimatePresence initial={false}>
                        {isActive && (
                          <motion.p
                            initial={{ height: 0, opacity: 0 }}
                            animate={{ height: "auto", opacity: 1 }}
                            exit={{ height: 0, opacity: 0 }}
                            transition={{ duration: 0.35, ease: softEase }}
                            className="overflow-hidden text-[14.5px] leading-relaxed text-[#F8FAFC]/75"
                          >
                            <span className="block pt-2.5">{step.description}</span>
                          </motion.p>
                        )}
                      </AnimatePresence>
                    </div>
                  </div>
                </button>
              );
            })}

            <div className="mt-6 flex items-center gap-2 text-[13px] text-[#F8FAFC]/60">
              <span className="grid size-6 place-items-center rounded-full border border-white/15">
                <Check className="size-3 text-[#FDE047]" />
              </span>
              One account · every role · no extra apps
            </div>
          </div>

          <div className="relative min-h-[460px] overflow-hidden rounded-[26px] border border-white/10 bg-[linear-gradient(150deg,#065F46_0%,#064E3B_52%,#064E3B_100%)] p-1.5">
            <div className="adom-grain absolute inset-0 opacity-60" aria-hidden="true" />
            <div
              className="pointer-events-none absolute -bottom-32 left-1/3 size-[26rem] rounded-full bg-[radial-gradient(circle,rgba(250,204,21,0.16),transparent_65%)] blur-2xl"
              aria-hidden="true"
            />
            <div className="relative h-full rounded-[21px] border border-white/8 bg-[#047857]/40 p-5 sm:p-7">
              <AnimatePresence mode="wait" initial={false}>
                <motion.div
                  key={current.panel}
                  role="tabpanel"
                  initial={reduce ? false : { opacity: 0, y: 16 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={reduce ? undefined : { opacity: 0, y: -12 }}
                  transition={{ duration: 0.32, ease: softEase }}
                  className="flex h-full flex-col"
                >
                  {current.panel === "buy" && <BuyPanel />}
                  {current.panel === "sell" && <SellPanel />}
                  {current.panel === "ride" && <RidePanel />}
                </motion.div>
              </AnimatePresence>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

function PanelHeader({ icon: Icon, title, meta }: { icon: typeof Store; title: string; meta: string }) {
  return (
    <div className="flex items-center justify-between">
      <div className="flex items-center gap-2.5">
        <span className="grid size-8 place-items-center rounded-lg bg-white/8 text-[#FDE047]">
          <Icon className="size-4" />
        </span>
        <p className="text-[14px] font-semibold text-[#F8FAFC]">{title}</p>
      </div>
      <span className="flex items-center gap-1.5 rounded-full border border-white/10 px-2.5 py-1 text-[11px] uppercase tracking-[0.14em] text-[#F8FAFC]/70">
        <span className="size-1.5 rounded-full bg-emerald-400" />
        {meta}
      </span>
    </div>
  );
}

function BuyPanel() {
  return (
    <>
      <PanelHeader icon={ShoppingBag} title="Marketplace" meta="Lagos · NG" />

      <div className="mt-5 flex-1 space-y-3">
        <div className="rounded-2xl border border-white/8 bg-white/[0.04] p-3">
          <div className="flex gap-3">
            {PRODUCT_MAP.get("grocery-box") && (
              <ProductArt
                product={PRODUCT_MAP.get("grocery-box")!}
                className="size-[92px] shrink-0 rounded-xl"
                iconClassName="size-8"
              />
            )}
            <div className="min-w-0 flex-1">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-[11px] uppercase tracking-[0.16em] text-[#FDE047]/70">Nearby</p>
                  <p className="mt-1 truncate text-[15px] font-semibold">Weekly Grocery Box</p>
                  <p className="mt-0.5 text-[12px] text-[#F8FAFC]/65">Fresh Basket · Yaba</p>
                </div>
                <span className="flex shrink-0 items-center gap-1 text-[12px] text-[#F8FAFC]/85">
                  <Star className="size-2.5 fill-[#FDE047] text-[#FDE047]" />
                  4.9
                </span>
              </div>
              <div className="mt-3 flex items-end justify-between">
                <div>
                  <p className="text-[17px] font-semibold text-[#F8FAFC]">₦42,500</p>
                  <p className="text-[12px] text-[#F8FAFC]/55 line-through">₦50,000</p>
                </div>
                <span className="flex h-7 items-center gap-1 rounded-full bg-[#FDE047] px-3 text-[12px] font-bold text-[#0F172A]">
                  <ShoppingBag className="size-3" />
                  Add
                </span>
              </div>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2">
          {[
            { icon: Clock, title: "Express", note: "28 min · ₦1,500", active: true },
            { icon: Package, title: "Scheduled", note: "Tomorrow · Free", active: false },
          ].map((option) => (
            <div
              key={option.title}
              className={`rounded-xl border p-3 ${
                option.active
                  ? "border-[#FDE047]/40 bg-[#FDE047]/10"
                  : "border-white/8 bg-white/[0.02]"
              }`}
            >
              <div className="flex items-center justify-between">
                <option.icon
                  className={`size-3.5 ${option.active ? "text-[#FDE047]" : "text-[#F8FAFC]/60"}`}
                />
                {option.active && (
                  <span className="grid size-4 place-items-center rounded-full bg-[#FDE047]">
                    <Check className="size-2.5 text-[#0F172A]" strokeWidth={3} />
                  </span>
                )}
              </div>
              <p className="mt-2 text-[13px] font-semibold">{option.title}</p>
              <p className="text-[11.5px] text-[#F8FAFC]/60">{option.note}</p>
            </div>
          ))}
        </div>

        <div className="rounded-xl border border-white/8 bg-white/[0.02] p-3">
          <p className="text-[11px] uppercase tracking-[0.18em] text-[#F8FAFC]/55">Buyer protection</p>
          <p className="mt-1.5 text-[13px] leading-relaxed text-[#F8FAFC]/85">
            Money only moves when your order lands. Report an issue within 48 hours for a full
            refund.
          </p>
        </div>
      </div>

      <div className="mt-4 flex items-center justify-between rounded-xl bg-[#FDE047] px-4 py-3 text-[#0F172A]">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.16em] opacity-60">Your pack</p>
          <p className="text-[16px] font-bold">2 items · ₦69,900</p>
        </div>
        <span className="flex items-center gap-1 text-[13px] font-bold">
          Checkout
          <ArrowUpRight className="size-3.5" />
        </span>
      </div>
    </>
  );
}

function SellPanel() {
  const bars = [42, 58, 46, 74, 61, 88, 96];
  const reduce = useReducedMotion();

  return (
    <>
      <PanelHeader icon={Store} title="Seller studio" meta="Live store" />

      <div className="mt-5 rounded-2xl border border-white/8 bg-white/[0.04] p-4">
        <div className="flex items-start justify-between">
          <div>
            <p className="text-[11.5px] uppercase tracking-[0.18em] text-[#F8FAFC]/60">Revenue · 7d</p>
            <p className="mt-1.5 font-display text-[28px] font-medium tracking-[-0.03em]">₦482,500</p>
          </div>
          <span className="flex items-center gap-1 rounded-full bg-emerald-400/12 px-2 py-1 text-[11.5px] font-semibold text-emerald-300">
            <TrendingUp className="size-3" />
            +18.4%
          </span>
        </div>

        <div className="mt-5 flex h-[92px] items-end gap-2">
          {bars.map((height, index) => (
            <motion.span
              key={index}
              initial={reduce ? false : { scaleY: 0.15, opacity: 0.4 }}
              animate={{ scaleY: 1, opacity: 1 }}
              transition={{ duration: 0.7, delay: 0.1 + index * 0.05, ease: softEase }}
              style={{ height: `${height}%` }}
              className={`flex-1 origin-bottom rounded-t-[5px] ${
                index === bars.length - 1 ? "bg-[#FDE047]" : "bg-[#F8FAFC]/14"
              }`}
            />
          ))}
        </div>
        <div className="mt-2 flex justify-between text-[10.5px] uppercase tracking-[0.1em] text-[#F8FAFC]/50">
          {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((day) => (
            <span key={day}>{day}</span>
          ))}
        </div>
      </div>

      <div className="mt-3 space-y-2">
        {[
          { name: "Smartphone Pro 256GB", price: "₦485,000", status: "Ready for rider" },
          { name: "Premium Sneakers · 42", price: "₦58,000", status: "Packed" },
        ].map((order) => (
          <div
            key={order.name}
            className="flex items-center justify-between gap-3 rounded-xl border border-white/8 bg-white/[0.02] px-3 py-2.5"
          >
            <div className="min-w-0">
              <p className="truncate text-[13px] font-medium">{order.name}</p>
              <p className="text-[11px] text-[#F8FAFC]/60">{order.status}</p>
            </div>
            <span className="shrink-0 text-[13px] font-semibold text-[#FDE047]">{order.price}</span>
          </div>
        ))}
      </div>

      <div className="mt-4 grid grid-cols-3 gap-2">
        {[
          { value: "37", label: "Orders" },
          { value: "4.9", label: "Rating" },
          { value: "98%", label: "On time" },
        ].map((stat) => (
          <div key={stat.label} className="rounded-xl border border-white/8 bg-white/[0.02] p-3 text-center">
            <p className="font-display text-[17px] font-medium">{stat.value}</p>
            <p className="text-[10.5px] uppercase tracking-[0.14em] text-[#F8FAFC]/55">{stat.label}</p>
          </div>
        ))}
      </div>
    </>
  );
}

function RidePanel() {
  const [online, setOnline] = useState(true);

  return (
    <>
      <PanelHeader icon={Bike} title="Rider hub" meta="Lagos mainland" />

      <div className="mt-5 flex items-center justify-between rounded-2xl border border-white/8 bg-white/[0.04] px-4 py-3.5">
        <div>
          <p className="text-[13px] font-semibold">Go online</p>
          <p className="text-[11.5px] text-[#F8FAFC]/60">Accept pickups within 4 km</p>
        </div>
        <button
          type="button"
          role="switch"
          aria-checked={online}
          aria-label="Toggle rider availability"
          onClick={() => setOnline((value) => !value)}
          className={`relative h-6 w-11 rounded-full transition ${online ? "bg-[#FDE047]" : "bg-white/12"}`}
        >
          <motion.span
            layout
            transition={{ type: "spring", stiffness: 480, damping: 32 }}
            className={`absolute top-1 size-4 rounded-full ${
              online ? "left-6 bg-[#0F172A]" : "left-1 bg-[#F8FAFC]/60"
            }`}
          />
        </button>
      </div>

      <div className="mt-3 grid grid-cols-2 gap-2">
        <div className="rounded-xl border border-white/8 bg-white/[0.02] p-3">
          <p className="text-[11px] uppercase tracking-[0.16em] text-[#F8FAFC]/55">This week</p>
          <p className="mt-1.5 font-display text-[22px] font-medium">₦18,450</p>
          <p className="text-[11px] text-emerald-300">12 deliveries</p>
        </div>
        <div className="relative overflow-hidden rounded-xl border border-white/8 bg-white/[0.02] p-3">
          <p className="text-[11px] uppercase tracking-[0.16em] text-[#F8FAFC]/55">Settlement</p>
          <p className="mt-1.5 font-display text-[22px] font-medium">Instant</p>
          <p className="text-[11px] text-[#F8FAFC]/60">Xedruo wallet</p>
        </div>
      </div>

      <div className="relative mt-3 overflow-hidden rounded-2xl border border-white/8 bg-[radial-gradient(130%_110%_at_20%_0%,#065F46,#064E3B)] p-4">
        <div className="adom-dotgrid absolute inset-0 opacity-40" />
        <div className="relative flex items-center justify-between">
          <div>
            <p className="text-[11px] uppercase tracking-[0.16em] text-[#FDE047]/70">Nearby request</p>
            <p className="mt-1 text-[14px] font-semibold">Peak Produce → Lekki Phase 1</p>
            <p className="mt-1 flex items-center gap-2 text-[11.5px] text-[#F8FAFC]/65">
              <MapPin className="size-3" /> 3.2 km · 18 min
            </p>
          </div>
          <span className="rounded-xl bg-[#FDE047] px-3 py-2 text-[13px] font-bold text-[#0F172A]">
            ₦1,450
          </span>
        </div>
        <div className="relative mt-4 flex gap-2">
          <button
            type="button"
            className="flex h-8 flex-1 items-center justify-center gap-1.5 rounded-lg bg-white/10 text-[12.5px] font-semibold"
          >
            Decline
          </button>
          <button
            type="button"
            className="flex h-8 flex-[1.4] items-center justify-center gap-1.5 rounded-lg bg-[#FDE047] text-[12.5px] font-bold text-[#0F172A]"
          >
            Accept pickup
            <ArrowUpRight className="size-3" />
          </button>
        </div>
      </div>
    </>
  );
}
