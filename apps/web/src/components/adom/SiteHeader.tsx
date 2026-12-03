import { useEffect, useState } from "react";
import { useNavigate } from "react-router";
import { AnimatePresence, motion, useScroll, useSpring } from "framer-motion";
import {
  ArrowRight,
  ChevronDown,
  LogOut,
  Menu,
  Search,
  ShieldCheck,
  ShoppingBag,
  UserRound,
  X,
} from "lucide-react";

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useAdom } from "@/context/adom";
import { cn } from "@/lib/utils";
import { AdomMark, GoogleMark, Marquee, softEase } from "./primitives";

const NAV = [
  { label: "Shop", href: "#catalogue" },
  { label: "How it works", href: "#how" },
];

const TICKER = [
  "Free delivery over â‚¦150,000",
  "Same-day delivery in 32 cities",
  "Buyer protection on every order",
  "Pay on delivery available",
  "One account across the Xedruo ecosystem",
];

function focusCatalogue() {
  document.getElementById("catalogue")?.scrollIntoView({ behavior: "smooth" });
  window.setTimeout(() => document.getElementById("catalogue-search")?.focus(), 650);
}

export function SiteHeader() {
  const { user, cartCount, setCartOpen, openAuth, signOut, authLoading } = useAdom();
  const navigate = useNavigate();
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const { scrollYProgress } = useScroll();
  const progress = useSpring(scrollYProgress, { stiffness: 140, damping: 26, restDelta: 0.001 });

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 28);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    if (!menuOpen) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setMenuOpen(false);
    };
    document.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = previous;
      document.removeEventListener("keydown", onKey);
    };
  }, [menuOpen]);

  const go = (href: string) => {
    setMenuOpen(false);
    const target = document.querySelector(href);
    if (target) target.scrollIntoView({ behavior: "smooth" });
  };

  return (
    <header className="fixed inset-x-0 top-0 z-50">
      <div className="border-b border-white/10 bg-[#065F46] text-[#F8FAFC]/85">
        <Marquee
          items={TICKER}
          duration={52}
          className="h-8"
          itemClassName="text-[12.5px] tracking-[0.06em] text-[#F8FAFC]/85"
        />
      </div>

      <div
        className={cn(
          "border-b transition-all duration-500",
          scrolled
            ? "border-[#047857]/10 bg-[#F8FAFC]/90 text-[#0F172A] backdrop-blur-xl"
            : "border-transparent bg-transparent text-[#F8FAFC]",
        )}
      >
        <div className="mx-auto flex h-16 max-w-[1240px] items-center gap-6 px-6 sm:px-10">
          <a
            href="#top"
            className="shrink-0"
            onClick={(event) => {
              event.preventDefault();
              window.scrollTo({ top: 0, behavior: "smooth" });
            }}
            aria-label="Adom home"
          >
            <AdomMark tone={scrolled ? "dark" : "light"} />
          </a>

          <nav className="hidden items-center gap-1 lg:flex">
            {NAV.map((item) => (
              <a
                key={item.href}
                href={item.href}
                onClick={(event) => {
                  event.preventDefault();
                  go(item.href);
                }}
                className={cn(
                  "rounded-full px-3.5 py-2 text-[14.5px] font-medium transition",
                  scrolled
                    ? "text-slate-700 hover:bg-[#047857]/6 hover:text-[#0F172A]"
                    : "text-[#F8FAFC]/90 hover:bg-white/8 hover:text-[#F8FAFC]",
                )}
              >
                {item.label}
              </a>
            ))}
          </nav>

          <div className="ml-auto flex items-center gap-1.5">
            <button
              type="button"
              onClick={focusCatalogue}
              aria-label="Search the catalogue"
              className={cn(
                "grid size-10 place-items-center rounded-full transition",
                scrolled
                  ? "text-slate-700 hover:bg-[#047857]/6 hover:text-[#0F172A]"
                  : "text-[#F8FAFC]/90 hover:bg-white/8 hover:text-[#F8FAFC]",
              )}
            >
              <Search className="size-[18px]" />
            </button>

            <button
              type="button"
              onClick={() => setCartOpen(true)}
              aria-label={`Cart with ${cartCount} items`}
              className={cn(
                "relative grid size-10 place-items-center rounded-full transition",
                scrolled
                  ? "text-slate-700 hover:bg-[#047857]/6 hover:text-[#0F172A]"
                  : "text-[#F8FAFC]/90 hover:bg-white/8 hover:text-[#F8FAFC]",
              )}
            >
              <ShoppingBag className="size-[18px]" />
              <AnimatePresence>
                {cartCount > 0 && (
                  <motion.span
                    key={cartCount}
                    initial={{ scale: 0.4, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    exit={{ scale: 0.4, opacity: 0 }}
                    transition={{ type: "spring", stiffness: 400, damping: 18 }}
                    className="absolute -right-0.5 -top-0.5 grid size-[18px] place-items-center rounded-full bg-[#FDE047] text-[11.5px] font-bold text-[#0F172A]"
                  >
                    {cartCount}
                  </motion.span>
                )}
              </AnimatePresence>
            </button>

            {authLoading ? (
              <div className="ml-1 hidden h-9 w-9 animate-pulse rounded-full bg-white/10 sm:block" />
            ) : user ? (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <button
                    type="button"
                    className={cn(
                      "ml-1 flex h-9 items-center gap-2 rounded-full pl-1 pr-2.5 transition",
                      scrolled
                        ? "bg-[#047857] text-[#F8FAFC] hover:bg-[#065F46]"
                        : "bg-white/10 text-[#F8FAFC] ring-1 ring-white/15 hover:bg-white/15",
                    )}
                    aria-label="Account menu"
                  >
                    {user.avatarUrl ? (
                      <img
                        src={user.avatarUrl}
                        alt=""
                        referrerPolicy="no-referrer"
                        className="size-7 rounded-full object-cover"
                      />
                    ) : (
                      <span className="grid size-7 place-items-center rounded-full bg-[#FDE047] text-[13px] font-bold text-[#0F172A]">
                        {(user.name || user.email || "Adom member").slice(0, 1).toUpperCase()}
                      </span>
                    )}
                    <ChevronDown className="size-3.5 opacity-70" />
                  </button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-60 rounded-2xl border-[#047857]/10 p-1.5">
                  <DropdownMenuLabel className="px-2.5 py-2">
                    <span className="block truncate text-[14.5px] font-semibold text-[#0F172A]">
                      {user.name || "Adom member"}
                    </span>
                    <span className="mt-0.5 block truncate text-[13px] font-normal text-slate-600">
                      {user.email}
                    </span>
                  </DropdownMenuLabel>
                  <DropdownMenuSeparator className="bg-[#047857]/10" />
                  <DropdownMenuItem
                    onClick={() => setCartOpen(true)}
                    className="cursor-pointer gap-2 rounded-lg px-2.5 py-2 text-[14px]"
                  >
                    <ShoppingBag className="size-3.5" />
                    Your pack
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    onClick={focusCatalogue}
                    className="cursor-pointer gap-2 rounded-lg px-2.5 py-2 text-[14px]"
                  >
                    <UserRound className="size-3.5" />
                    Keep shopping
                  </DropdownMenuItem>
                  {user.role === "admin" ? (
                    <>
                      <DropdownMenuSeparator className="bg-[#047857]/10" />
                      <DropdownMenuItem
                        onClick={() => navigate("/admin")}
                        className="cursor-pointer gap-2 rounded-lg px-2.5 py-2 text-[14px]"
                      >
                        <ShieldCheck className="size-3.5" />
                        Admin console
                      </DropdownMenuItem>
                    </>
                  ) : null}
                  <DropdownMenuSeparator className="bg-[#047857]/10" />
                  <DropdownMenuItem
                    onClick={() => void signOut()}
                    className="cursor-pointer gap-2 rounded-lg px-2.5 py-2 text-[14px] text-[#B42225] focus:text-[#B42225]"
                  >
                    <LogOut className="size-3.5" />
                    Sign out
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            ) : (
              <div className="ml-1 hidden items-center gap-1.5 sm:flex">
                <button
                  type="button"
                  onClick={() => openAuth("signin")}
                  className={cn(
                    "h-9 rounded-full px-3.5 text-[14.5px] font-medium transition",
                    scrolled
                      ? "text-slate-700 hover:bg-[#047857]/6 hover:text-[#0F172A]"
                      : "text-[#F8FAFC]/95 hover:bg-white/8 hover:text-[#F8FAFC]",
                  )}
                >
                  Sign in
                </button>
                <button
                  type="button"
                  onClick={() => openAuth("signup")}
                  disabled={authLoading}
                  className="flex h-9 items-center gap-2 rounded-full bg-[#FDE047] px-4 text-[14.5px] font-bold text-[#0F172A] transition hover:bg-[#FACC15] active:scale-[0.98]"
                >
                  Get started
                  <ArrowRight className="size-3.5" />
                </button>
              </div>
            )}

            <button
              type="button"
              onClick={() => setMenuOpen(true)}
              aria-label="Open menu"
              aria-expanded={menuOpen}
              className={cn(
                "grid size-10 place-items-center rounded-full transition lg:hidden",
                scrolled
                  ? "text-slate-700 hover:bg-[#047857]/6"
                  : "text-[#F8FAFC]/95 hover:bg-white/8",
              )}
            >
              <Menu className="size-5" />
            </button>
          </div>
        </div>

        <motion.div
          style={{ scaleX: progress }}
          className={cn(
            "h-[2px] origin-left bg-[#FDE047] transition-opacity",
            scrolled ? "opacity-100" : "opacity-0",
          )}
        />
      </div>

      <AnimatePresence>
        {menuOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[70] bg-[#0F172A]/60 backdrop-blur-sm lg:hidden"
          >
            <motion.div
              role="dialog"
              aria-modal="true"
              aria-label="Adom menu"
              initial={{ y: "-100%" }}
              animate={{ y: 0 }}
              exit={{ y: "-100%" }}
              transition={{ duration: 0.4, ease: softEase }}
              className="absolute inset-x-0 top-0 max-h-[100dvh] overflow-y-auto rounded-b-[28px] bg-[#F8FAFC] px-6 pb-8 pt-5 text-[#0F172A]"
            >
              <div className="flex items-center justify-between">
                <AdomMark tone="dark" />
                <button
                  type="button"
                  onClick={() => setMenuOpen(false)}
                  aria-label="Close menu"
                  className="grid size-10 place-items-center rounded-full border border-[#047857]/10 bg-white/60 text-slate-600"
                >
                  <X className="size-4" />
                </button>
              </div>

              <nav className="mt-8 flex flex-col">
                {NAV.map((item, index) => (
                  <motion.button
                    key={item.href}
                    type="button"
                    onClick={() => go(item.href)}
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.08 + index * 0.05, duration: 0.4, ease: softEase }}
                    className="group flex items-center justify-between border-b border-[#047857]/10 py-4 text-left"
                  >
                    <span className="font-display text-[28px] font-normal tracking-[-0.03em]">
                      {item.label}
                    </span>
                    <ArrowRight className="size-4 text-slate-500 transition group-hover:translate-x-1 group-hover:text-[#047857]" />
                  </motion.button>
                ))}
              </nav>

              <div className="mt-7 grid gap-2.5">
                {!user ? (
                  <>
                    <button
                      type="button"
                      onClick={() => {
                        setMenuOpen(false);
                        openAuth("signup");
                      }}
                      className="flex h-12 w-full items-center justify-center gap-2.5 rounded-xl bg-[#047857] text-[15px] font-semibold text-[#F8FAFC]"
                    >
                      Continue with Google or email
                      <ArrowRight className="size-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setMenuOpen(false);
                        openAuth("signin");
                      }}
                      className="flex h-11 w-full items-center justify-center gap-2 rounded-xl border border-[#047857]/12 bg-white/60 text-[14.5px] font-semibold text-[#047857]"
                    >
                      <GoogleMark className="size-4" />
                      Sign in
                    </button>
                  </>
                ) : (
                  <div className="flex items-center gap-3 rounded-2xl border border-[#047857]/10 bg-white/60 p-3">
                    <span className="grid size-10 place-items-center rounded-full bg-[#047857] text-[15px] font-bold text-[#FDE047]">
                      {((user.name || user.email || "Adom member").slice(0, 1)).toUpperCase()}
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-[15px] font-semibold">{user.name || "Adom member"}</p>
                      <p className="truncate text-[13px] text-slate-600">{user.email}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setMenuOpen(false);
                        void signOut();
                      }}
                      className="ml-auto rounded-lg px-2 py-1.5 text-[13px] font-semibold text-[#B42225]"
                    >
                      Sign out
                    </button>
                  </div>
                )}

                <button
                  type="button"
                  onClick={() => {
                    setMenuOpen(false);
                    setCartOpen(true);
                  }}
                  className="flex h-11 items-center justify-between rounded-xl border border-[#047857]/12 bg-white/60 px-4 text-[14.5px] font-semibold"
                >
                  <span className="flex items-center gap-2">
                    <ShoppingBag className="size-4" />
                    Your pack
                  </span>
                  <span className="rounded-full bg-[#047857] px-2 py-0.5 text-[12px] text-[#F8FAFC]">
                    {cartCount}
                  </span>
                </button>

                {user?.role === "admin" ? (
                  <button
                    type="button"
                    onClick={() => {
                      setMenuOpen(false);
                      navigate("/admin");
                    }}
                    className="flex h-11 items-center gap-2 rounded-xl border border-[#047857]/12 bg-white/60 px-4 text-[14.5px] font-semibold text-[#047857]"
                  >
                    <ShieldCheck className="size-4" />
                    Admin console
                  </button>
                ) : null}
              </div>

              <p className="mt-6 text-center text-[12.5px] text-slate-500">
                Delivering in Lagos, Nairobi and Accra, and expanding.
              </p>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
