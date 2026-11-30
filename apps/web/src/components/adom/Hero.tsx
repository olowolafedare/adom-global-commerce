import { motion, useReducedMotion } from "framer-motion";
import {
  ArrowRight,
  Check,
  ChevronRight,
  MapPin,
  ShieldCheck,
  Sparkles,
  Star,
  Timer,
  Truck,
} from "lucide-react";

import { CATEGORY_LIST, PRODUCT_MAP } from "@/lib/catalog";
import { AdomMark, Eyebrow, Marquee, softEase } from "./primitives";
import { ProductArt } from "./ProductArt";

const TRUST = [
  { icon: ShieldCheck, label: "Buyer protection" },
  { icon: Truck, label: "Same-day delivery" },
  { icon: Timer, label: "Pay on delivery" },
];

export function Hero() {
  const reduce = useReducedMotion();

  const goTo = (id: string) => document.getElementById(id)?.scrollIntoView({ behavior: "smooth" });

  return (
    <section id="top" className="relative isolate overflow-hidden bg-[#047857] text-[#F8FAFC]">
      {/* ambient layers */}
      <div className="adom-columns pointer-events-none absolute inset-0" aria-hidden="true" />
      <div className="adom-grain pointer-events-none absolute inset-0" aria-hidden="true" />
      <div
        className="pointer-events-none absolute -bottom-[38rem] left-1/2 h-[62rem] w-[86rem] -translate-x-1/2 rounded-[50%] bg-[radial-gradient(circle_at_center,rgba(250,204,21,0.20),rgba(34,197,94,0.10)_38%,transparent_68%)] blur-2xl"
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute inset-x-0 bottom-0 h-[26rem] bg-[linear-gradient(to_top,#047857,rgba(4,120,87,0.2))]"
        aria-hidden="true"
      />

      <div className="relative mx-auto max-w-[1240px] px-6 pb-16 pt-[7.5rem] sm:px-10 lg:pb-24 lg:pt-[9.5rem]">
        <div className="grid items-center gap-14 lg:grid-cols-[1.06fr_0.94fr] lg:gap-10">
          <div>
            <motion.div
              initial={reduce ? false : { opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, ease: softEase }}
            >
              <Eyebrow>Global commerce Â· local delivery</Eyebrow>
            </motion.div>

            <motion.h1
              initial={reduce ? false : { opacity: 0, y: 26 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8, ease: softEase, delay: 0.06 }}
              className="mt-6 font-display text-[clamp(2.6rem,5.7vw,4.9rem)] font-normal leading-[0.96] tracking-[-0.035em]"
            >
              <span className="adom-dots-text block">Everything</span>
              <span className="adom-dots-text block">you need,</span>
              <span className="mt-2 block text-[0.8em] leading-[1.04]">
                already <span className="text-[#FDE047]">on its way</span>
              </span>
            </motion.h1>

            <motion.p
              initial={reduce ? false : { opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.7, ease: softEase, delay: 0.16 }}
              className="mt-6 max-w-[48ch] text-[16.5px] leading-[1.75] text-[#F8FAFC]/85 sm:text-[17.5px]"
            >
              Adom is the online store and delivery network for real life Shop everyday
              essentials, add them to your pack, and watch every order travel from the shelf to
              your door
            </motion.p>

            <motion.div
              initial={reduce ? false : { opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.7, ease: softEase, delay: 0.24 }}
              className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center"
            >
              <button
                type="button"
                onClick={() => goTo("catalogue")}
                className="group flex h-[52px] items-center justify-center gap-2.5 rounded-full bg-[#FDE047] px-7 text-[15.5px] font-bold text-[#0F172A] transition hover:bg-[#FACC15] active:scale-[0.98]"
              >
                Start shopping
                <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" />
              </button>
              <button
                type="button"
                onClick={() => goTo("how")}
                className="group flex h-[52px] items-center justify-center gap-2.5 rounded-full border border-white/15 bg-white/[0.06] px-7 text-[15.5px] font-semibold text-[#F8FAFC] backdrop-blur transition hover:border-white/25 hover:bg-white/10 active:scale-[0.98]"
              >
                How it works
                <ChevronRight className="size-4 text-[#FDE047] transition-transform group-hover:translate-x-0.5" />
              </button>
            </motion.div>

            <motion.div
              initial={reduce ? false : { opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.8, delay: 0.36 }}
              className="mt-8 flex flex-wrap items-center gap-x-4 gap-y-2.5 text-[12.5px] text-[#F8FAFC]/70 sm:gap-x-5 sm:text-[13px]"
            >
              {TRUST.map(({ icon: Icon, label }) => (
                <span key={label} className="flex items-center gap-1.5">
                  <Icon className="size-3.5 text-[#FDE047]/80" />
                  {label}
                </span>
              ))}
              <span className="hidden items-center gap-1.5 sm:flex">
                <Star className="size-3.5 fill-[#FDE047] text-[#FDE047]" />
                4.9 from 12,000+ orders
              </span>
            </motion.div>
          </div>

          <OrderConsole />
        </div>
      </div>

      <div className="relative mx-auto max-w-[1240px] px-6 sm:px-10">
        <div className="flex flex-col gap-3 border-t border-white/10 py-5 sm:flex-row sm:items-center sm:gap-7">
          <span className="flex shrink-0 items-center gap-2 text-[11.5px] font-semibold uppercase tracking-[0.24em] text-[#F8FAFC]/55">
            <Sparkles className="size-3 text-[#FDE047]/70" />
            Shop by category
          </span>
          <Marquee
            items={CATEGORY_LIST.filter((category) => category.id !== "all").map(
              (category) => category.label,
            )}
            duration={48}
            itemClassName="font-display text-[15px] font-medium tracking-[-0.01em] text-[#F8FAFC]/70"
          />
        </div>
      </div>
    </section>
  );
}

function OrderConsole() {
  const reduce = useReducedMotion();

  return (
    <motion.div
      initial={reduce ? false : { opacity: 0, y: 36, rotate: -1.2 }}
      animate={{ opacity: 1, y: 0, rotate: 0 }}
      transition={{ duration: 0.95, ease: softEase, delay: 0.2 }}
      className="relative mx-auto w-full max-w-[410px] lg:max-w-[430px]"
    >
      <div className="relative rounded-[28px] border border-white/12 bg-[#065F46]/75 p-2 shadow-[0_50px_100px_-40px_rgba(0,0,0,0.9)] backdrop-blur-xl">
        <div className="rounded-[21px] border border-white/8 bg-[#047857] p-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <AdomMark tone="light" compact className="[&>span]:size-7 [&>span]:rounded-lg" />
              <div>
                <p className="text-[13.5px] font-semibold text-[#F8FAFC]">Order AD-4820</p>
                <p className="text-[11.5px] text-[#F8FAFC]/65">Fresh Basket Â· Yaba</p>
              </div>
            </div>
            <span className="flex items-center gap-1.5 rounded-full border border-[#FDE047]/25 bg-[#FDE047]/10 px-2.5 py-1 text-[11px] font-bold uppercase tracking-[0.1em] text-[#FDE047]">
              <span className="size-1.5 animate-pulse rounded-full bg-[#FDE047]" />
              Live
            </span>
          </div>

          <div className="relative mt-4 h-[186px] overflow-hidden rounded-2xl bg-[radial-gradient(140%_110%_at_15%_0%,#065F46,#064E3B_68%)]">
            <div className="adom-dotgrid absolute inset-0 opacity-50" />
            <svg viewBox="0 0 320 186" className="absolute inset-0 size-full" aria-hidden="true">
              <g stroke="rgba(248,250,252,0.07)" strokeWidth="1">
                <path d="M-10 44H330M-10 96H330M-10 144H330" />
                <path d="M64 -10V196M146 -10V196M228 -10V196M288 -10V196" />
              </g>
              <path
                d="M38 150C74 150 66 108 108 104s44 30 84 16 52-54 88-56"
                stroke="rgba(248,250,252,0.16)"
                strokeWidth="7"
                strokeLinecap="round"
                fill="none"
              />
              <path
                d="M38 150C74 150 66 108 108 104s44 30 84 16 52-54 88-56"
                stroke="#FDE047"
                strokeWidth="2"
                strokeLinecap="round"
                fill="none"
                className="adom-route"
              />
              <circle cx="38" cy="150" r="5" fill="#FDE047" />
              <circle cx="38" cy="150" r="10" fill="none" stroke="#FDE047" strokeOpacity="0.3" />
              <circle cx="280" cy="64" r="6" fill="#F8FAFC" />
              <circle cx="280" cy="64" r="12" fill="none" stroke="#F8FAFC" strokeOpacity="0.2" />
            </svg>

            <motion.div
              animate={reduce ? undefined : { y: [0, -5, 0] }}
              transition={{ duration: 3.6, repeat: Infinity, ease: "easeInOut" }}
              className="absolute left-[44%] top-[46%] flex items-center gap-2 rounded-full border border-white/15 bg-[#065F46]/90 py-1 pl-1 pr-3 shadow-lg backdrop-blur"
            >
              <span className="grid size-6 place-items-center rounded-full bg-[#FDE047] text-[#0F172A]">
                <Truck className="size-3" />
              </span>
              <span className="text-[11.5px] font-medium text-[#F8FAFC]/95">Courier Â· 1.2 km</span>
            </motion.div>

            <div className="absolute bottom-3 left-3 flex items-center gap-1.5 rounded-lg bg-[#047857]/80 px-2.5 py-1.5 text-[11.5px] text-[#F8FAFC]/90 backdrop-blur">
              <MapPin className="size-3 text-[#FDE047]" />
              Yaba â†’ Lekki Phase 1
            </div>
            <div className="absolute bottom-3 right-3 rounded-lg bg-[#FDE047] px-2.5 py-1.5 text-[11.5px] font-bold text-[#0F172A]">
              12 min
            </div>
          </div>

          <div className="mt-4">
            <div className="flex items-center justify-between">
              <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#F8FAFC]/55">
                Progress
              </p>
              <p className="text-[11.5px] text-[#F8FAFC]/70">Arriving soon</p>
            </div>
            <div className="mt-2.5 flex items-center">
              {["Placed", "Packed", "Moving", "Arriving"].map((step, index) => (
                <div key={step} className="flex flex-1 items-center last:flex-none">
                  <div className="flex flex-col items-center gap-1.5">
                    <span
                      className={
                        index < 3
                          ? "grid size-4 place-items-center rounded-full bg-[#FDE047] text-[#0F172A]"
                          : "size-4 rounded-full border border-[#F8FAFC]/25"
                      }
                    >
                      {index < 3 && <Check className="size-2.5" strokeWidth={3} />}
                    </span>
                    <span
                      className={
                        index < 3
                          ? "text-[10.5px] font-semibold text-[#F8FAFC]/90"
                          : "text-[10.5px] text-[#F8FAFC]/55"
                      }
                    >
                      {step}
                    </span>
                  </div>
                  {index < 3 && (
                    <span className="mx-1 mb-4 h-px flex-1 bg-[#FDE047]/30">
                      <motion.span
                        className="block h-px bg-[#FDE047]"
                        initial={{ width: 0 }}
                        animate={{ width: index === 2 ? "60%" : "100%" }}
                        transition={{ duration: 1.1, delay: 0.7 + index * 0.18, ease: softEase }}
                      />
                    </span>
                  )}
                </div>
              ))}
            </div>
          </div>

          <div className="mt-4 flex items-center gap-2.5 rounded-xl border border-white/8 bg-white/[0.04] p-2">
            {["grocery-box", "headphones-anc"].map((id) => {
              const product = PRODUCT_MAP.get(id);
              return product ? (
                <ProductArt
                  key={id}
                  product={product}
                  className="size-9 rounded-lg"
                  iconClassName="size-4"
                />
              ) : null;
            })}
            <div className="min-w-0 flex-1">
              <p className="truncate text-[12.5px] font-medium text-[#F8FAFC]/95">
                Weekly Grocery Box + 2
              </p>
              <p className="text-[11px] text-[#F8FAFC]/60">Free delivery applied</p>
            </div>
            <p className="shrink-0 text-[13.5px] font-semibold text-[#FDE047]">â‚¦42,500</p>
          </div>
        </div>
      </div>

      <motion.div
        animate={reduce ? undefined : { y: [0, -8, 0] }}
        transition={{ duration: 5, repeat: Infinity, ease: "easeInOut" }}
        className="absolute -left-4 -top-6 hidden items-center gap-2 rounded-2xl border border-white/10 bg-[#F8FAFC] px-3.5 py-2.5 text-[#0F172A] shadow-xl sm:flex"
      >
        <span className="grid size-7 place-items-center rounded-full bg-[#047857] text-[#FDE047]">
          <Check className="size-3.5" strokeWidth={3} />
        </span>
        <div>
          <p className="text-[12px] font-bold">Order confirmed</p>
          <p className="text-[11px] text-slate-600">Paid on delivery</p>
        </div>
      </motion.div>

      <motion.div
        animate={reduce ? undefined : { y: [0, 9, 0] }}
        transition={{ duration: 5.8, repeat: Infinity, ease: "easeInOut", delay: 0.6 }}
        className="absolute -bottom-8 right-0 hidden items-center gap-2 rounded-2xl border border-white/10 bg-[#065F46]/90 px-3.5 py-2.5 shadow-xl backdrop-blur sm:flex"
      >
        <span className="grid size-7 place-items-center rounded-full bg-[#FDE047] text-[#0F172A]">
          <Truck className="size-3.5" />
        </span>
        <div>
          <p className="text-[12px] font-semibold text-[#F8FAFC]">Musa is on the way</p>
          <p className="text-[11px] text-[#F8FAFC]/65">Rated 4.9 Â· 812 deliveries</p>
        </div>
      </motion.div>
    </motion.div>
  );
}
