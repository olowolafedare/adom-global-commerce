import { useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  ArrowUpRight,
  Check,
  ChevronRight,
  Clock,
  Package,
  ShoppingBag,
  Star,
  Store,
} from "lucide-react";

import { PRODUCT_MAP } from "@/lib/catalog";
import { Eyebrow, softEase } from "./primitives";
import { ProductArt } from "./ProductArt";

const STEPS = [
  {
    id: "shop",
    index: "01",
    label: "Shop",
    title: "Shop a store you can trust.",
    description:
      "Real ratings and transparent prices Add everyday essentials to your pack, choose express or scheduled delivery, and pay on arrival if you prefer.",
    panel: "buy",
  },
  {
    id: "pay",
    index: "02",
    label: "Pay",
    title: "Pay your way at checkout.",
    description:
      "Review your pack, add a delivery address and place your order in seconds Pay on delivery or online â€” buyer protection covers every order.",
    panel: "buy",
  },
  {
    id: "receive",
    index: "03",
    label: "Receive",
    title: "Track it to your door.",
    description:
      "Follow every step from packed to delivered A courier near you picks up your order and brings it the same day.",
    panel: "buy",
  },
] as const;

export function HowItWorks() {
  const [active, setActive] = useState<(typeof STEPS)[number]["id"]>("shop");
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
            One account to shop, pay and track every delivery from shelf to door
          </p>
        </div>

        <div className="mt-12 grid gap-8 lg:grid-cols-[0.86fr_1.14fr] lg:gap-14">
          <div role="tablist" aria-label="How it works" className="flex flex-col">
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
              One account Â· every order Â· no extra apps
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
      <PanelHeader icon={ShoppingBag} title="Catalogue" meta="Lagos Â· NG" />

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
                  <p className="mt-0.5 text-[12px] text-[#F8FAFC]/65">Fresh Basket Â· Yaba</p>
                </div>
                <span className="flex shrink-0 items-center gap-1 text-[12px] text-[#F8FAFC]/85">
                  <Star className="size-2.5 fill-[#FDE047] text-[#FDE047]" />
                  4.9
                </span>
              </div>
              <div className="mt-3 flex items-end justify-between">
                <div>
                  <p className="text-[17px] font-semibold text-[#F8FAFC]">â‚¦42,500</p>
                  <p className="text-[12px] text-[#F8FAFC]/55 line-through">â‚¦50,000</p>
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
            { icon: Clock, title: "Express", note: "28 min Â· â‚¦1,500", active: true },
            { icon: Package, title: "Scheduled", note: "Tomorrow Â· Free", active: false },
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
            Money only moves when your order lands Report an issue within 48 hours for a full
            refund
          </p>
        </div>
      </div>

      <div className="mt-4 flex items-center justify-between rounded-xl bg-[#FDE047] px-4 py-3 text-[#0F172A]">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.16em] opacity-60">Your pack</p>
          <p className="text-[16px] font-bold">2 items Â· â‚¦69,900</p>
        </div>
        <span className="flex items-center gap-1 text-[13px] font-bold">
          Checkout
          <ArrowUpRight className="size-3.5" />
        </span>
      </div>
    </>
  );
}

