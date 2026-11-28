import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowRight, Eye, EyeOff, Loader2, Lock, ShieldCheck, User, X } from "lucide-react";

import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { useAdom } from "@/context/adom";
import { cn } from "@/lib/utils";
import { AdomMark, GoogleMark, softEase } from "./primitives";

const inputClass =
  "h-[52px] w-full rounded-[14px] border border-[#047857]/12 bg-white px-11 text-[16px] text-[#0F172A] shadow-[0_1px_0_rgba(15,23,42,0.02)] outline-none transition placeholder:text-slate-500 hover:border-[#047857]/22 focus:border-[#047857]/45 focus:ring-4 focus:ring-[#047857]/8";

const focusRing =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#047857]/45 focus-visible:ring-offset-2 focus-visible:ring-offset-[#F8FAFC]";

export function AuthDialog() {
  const {
    authOpen,
    authMode,
    closeAuth,
    changeAuthMode,
    signIn,
    signUp,
    signInWithGoogle,
    signUpWithGoogle,
    googleClientId,
    authError,
    authNext,
  } = useAdom();

  const [name, setName] = useState("");
  const [phoneNumber, setPhoneNumber] = useState("");
  const [countryCode, setCountryCode] = useState("NG");
  const [xedruoId, setXedruoId] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState<"email" | "google" | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    if (!authOpen) {
      setBusy(null);
      setError(null);
      setNotice(null);
      setPassword("");
      setShowPassword(false);
    }
  }, [authOpen]);

  useEffect(() => {
    setError(null);
    setNotice(null);
  }, [authMode]);

  const authErrorMessage = (() => {
    if (!authError) return null;
    switch (authError) {
      case "account_not_found":
        return "Account not found. Please create an account.";
      case "account_exists":
        return "An account already exists with this Google account. Please sign in instead.";
      case "oauth_failed":
        return "Google authentication failed. Please try again.";
      default:
        return "Authentication failed. Please try again.";
    }
  })();

  const displayError = error || authErrorMessage;

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setBusy("email");
    setError(null);
    setNotice(null);
    try {
      if (authMode === "signup") {
        await signUp(name, phoneNumber, countryCode, password);
        setNotice("Registration created. Continue with Google to link and sign in.");
      } else {
        await signIn(xedruoId, password);
      }
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Authentication failed.");
    } finally {
      setBusy(null);
    }
  };

  const handleGoogle = async () => {
    setBusy("google");
    setError(null);
    try {
      if (authMode === "signup") {
        await signUpWithGoogle(authNext ?? undefined);
      } else {
        await signInWithGoogle(authNext ?? undefined);
      }
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Could not start Google sign-in.");
      setBusy(null);
    }
  };

  return (
    <Dialog open={authOpen} onOpenChange={(open) => !open && closeAuth()}>
      <DialogContent
        showCloseButton={false}
        overlayClassName="bg-[#0F172A]/55 backdrop-blur-[6px]"
        className="max-w-[min(980px,calc(100vw-1.25rem))] gap-0 overflow-hidden rounded-[24px] border-0 bg-[#F8FAFC] p-0 text-[#0F172A] shadow-[0_50px_130px_-40px_rgba(5,19,15,0.75)] sm:max-w-[min(980px,calc(100vw-2rem))] sm:rounded-[30px]"
      >
        <button
          type="button"
          onClick={closeAuth}
          aria-label="Close sign-in"
          className="absolute right-4 top-4 z-30 grid size-9 place-items-center rounded-full border border-white/25 bg-white/15 text-white backdrop-blur-sm transition hover:bg-white/25 lg:border-[#047857]/12 lg:bg-white/70 lg:text-slate-600 lg:hover:bg-white lg:hover:text-[#0F172A]"
        >
          <X className="size-4" />
        </button>

        <div className="grid max-h-[92dvh] overflow-y-auto overscroll-contain lg:max-h-[min(88dvh,800px)] lg:grid-cols-[0.86fr_1fr] lg:overflow-hidden">
          {/* Compact brand band on small screens */}
          <div className="relative overflow-hidden bg-[#047857] px-6 py-4 text-[#F8FAFC] lg:hidden">
            <div className="adom-grain absolute inset-0" />
            <div className="absolute -right-12 -top-20 size-52 rounded-full bg-[radial-gradient(circle,rgba(250,204,21,0.24),transparent_65%)] blur-2xl" />
            <div className="relative flex items-center justify-between gap-4 pr-12">
              <AdomMark tone="light" />
              <p className="text-right font-display text-[14px] leading-tight tracking-[-0.01em] text-[#F8FAFC]/85">
                One pack. <span className="text-[#FDE047]">Every</span> trail.
              </p>
            </div>
          </div>

          {/* Brand rail — desktop */}
          <aside className="relative hidden flex-col justify-between overflow-hidden bg-[#047857] p-10 lg:flex">
            <div className="adom-grain absolute inset-0" />
            <div className="adom-columns absolute inset-0 opacity-60" />
            <div className="absolute -bottom-24 left-1/2 size-[420px] -translate-x-1/2 rounded-full bg-[radial-gradient(circle,rgba(250,204,21,0.22),transparent_65%)] blur-2xl" />

            <div className="relative">
              <AdomMark tone="light" />
              <h2 className="mt-14 max-w-[280px] font-display text-[40px] font-normal leading-[1] tracking-[-0.035em] text-[#F8FAFC]">
                One pack.
                <br />
                <span className="text-[#FDE047]">Every</span> trail.
              </h2>
              <p className="mt-5 max-w-[270px] text-[15.5px] leading-[1.7] text-[#F8FAFC]/85">
                Shop everyday essentials and track every delivery — one Adom account covers it
                all.
              </p>
            </div>

            <div className="relative space-y-4">
              <svg viewBox="0 0 260 90" fill="none" className="w-full" aria-hidden="true">
                <path
                  d="M4 78C42 78 44 34 82 34s38 30 76 30 40-52 98-52"
                  stroke="#FDE047"
                  strokeOpacity="0.5"
                  strokeWidth="1.4"
                  strokeDasharray="4 6"
                  className="adom-dash"
                />
                <circle cx="4" cy="78" r="3.5" fill="#FDE047" />
                <circle cx="160" cy="64" r="3.5" fill="#F8FAFC" fillOpacity="0.6" />
                <circle cx="256" cy="12" r="4" fill="#FDE047" />
              </svg>
              <div className="grid grid-cols-2 gap-3 border-t border-white/10 pt-5 text-[#F8FAFC]">
                <div>
                  <p className="font-display text-[26px] font-medium leading-none">5,000+</p>
                  <p className="mt-1.5 text-[11.5px] uppercase tracking-[0.16em] text-[#F8FAFC]/65">
                    Products listed
                  </p>
                </div>
                <div>
                  <p className="font-display text-[26px] font-medium leading-none">32</p>
                  <p className="mt-1.5 text-[11.5px] uppercase tracking-[0.16em] text-[#F8FAFC]/65">
                    Cities on the map
                  </p>
                </div>
              </div>
            </div>
          </aside>

          {/* Form */}
          <section className="relative flex flex-col justify-center px-6 pb-9 pt-7 sm:px-10 sm:py-10">
            <motion.div
              key={authMode}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.32, ease: softEase }}
            >
              <DialogTitle className="font-display text-[30px] font-normal leading-[1.05] tracking-[-0.035em] sm:text-[36px]">
                {authMode === "signup" ? "Start your trail." : "Welcome back."}
              </DialogTitle>
              <DialogDescription className="mt-2.5 max-w-[42ch] text-[15px] leading-relaxed text-slate-600">
                {authMode === "signup"
                  ? "Create one account for shopping and deliveries."
                  : "Sign in to sync your cart and orders."}
              </DialogDescription>
            </motion.div>

            <div className="relative mt-6 grid w-full grid-cols-2 rounded-full border border-[#047857]/10 bg-white/70 p-1 sm:inline-flex sm:w-fit">
              {(["signin", "signup"] as const).map((mode) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => changeAuthMode(mode)}
                  aria-pressed={authMode === mode}
                  className={cn(
                    "relative rounded-full px-4 py-2 text-[14px] font-semibold transition-colors",
                    focusRing,
                    authMode === mode ? "text-[#F8FAFC]" : "text-slate-600 hover:text-[#0F172A]",
                  )}
                >
                  {authMode === mode && (
                    <motion.span
                      layoutId="auth-segment"
                      className="absolute inset-0 rounded-full bg-[#047857] shadow-[0_10px_22px_-14px_rgba(4,120,87,0.95)]"
                      transition={{ type: "spring", stiffness: 420, damping: 34 }}
                    />
                  )}
                  <span className="relative">{mode === "signin" ? "Sign in" : "Create account"}</span>
                </button>
              ))}
            </div>

            {googleClientId && (
              <>
                <button
                  type="button"
                  onClick={handleGoogle}
                  disabled={busy !== null}
                  className={cn(
                    "mt-6 flex h-[52px] w-full items-center justify-center gap-3 rounded-[14px] border border-[#047857]/12 bg-white text-[16px] font-semibold text-[#0F172A] shadow-[0_2px_10px_-6px_rgba(15,23,42,0.25)] transition hover:-translate-y-px hover:border-[#047857]/25 hover:bg-white/70 active:translate-y-0 active:scale-[0.995] disabled:opacity-60",
                    focusRing,
                  )}
                >
                  {busy === "google" ? <Loader2 className="size-4 animate-spin" /> : <GoogleMark />}
                  {authMode === "signup" ? "Create account with Google" : "Continue with Google"}
                </button>

                <div className="my-6 flex items-center gap-3">
                  <span className="h-px flex-1 bg-[#047857]/10" />
                  <span className="text-[11.5px] font-semibold uppercase tracking-[0.22em] text-slate-500">
                    or use Xedruo ID
                  </span>
                  <span className="h-px flex-1 bg-[#047857]/10" />
                </div>
              </>
            )}

            <form onSubmit={handleSubmit} className="space-y-3.5">
              <AnimatePresence initial={false}>
                {authMode === "signup" && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: "auto" }}
                    exit={{ opacity: 0, height: 0 }}
                    transition={{
                      height: { duration: 0.34, ease: softEase },
                      opacity: { duration: 0.22, ease: softEase },
                    }}
                    className="overflow-hidden"
                  >
                    <label className="relative block">
                      <span className="sr-only">Full name</span>
                      <User className="pointer-events-none absolute left-4 top-1/2 size-4 -translate-y-1/2 text-slate-500" />
                      <input
                        value={name}
                        onChange={(event) => setName(event.target.value)}
                        placeholder="Full name"
                        autoComplete="name"
                        required={authMode === "signup"}
                        className={inputClass}
                      />
                    </label>
                  </motion.div>
                )}
              </AnimatePresence>

              {authMode === "signup" ? (
                <div className="grid grid-cols-[92px_1fr] gap-2">
                  <label className="relative block">
                    <span className="sr-only">Country code</span>
                    <input
                      value={countryCode}
                      onChange={(event) => setCountryCode(event.target.value.toUpperCase())}
                      placeholder="NG"
                      maxLength={2}
                      required
                      className="h-[52px] w-full rounded-[14px] border border-[#047857]/12 bg-white px-3 text-center text-[15px] uppercase outline-none focus:border-[#047857]/45 focus:ring-4 focus:ring-[#047857]/8"
                    />
                  </label>
                  <label className="relative block">
                    <span className="sr-only">Phone number</span>
                    <input
                      value={phoneNumber}
                      onChange={(event) => setPhoneNumber(event.target.value)}
                      placeholder="8012345678"
                      type="tel"
                      autoComplete="tel"
                      required
                      className={inputClass.replace(" px-11", " px-4")}
                    />
                  </label>
                </div>
              ) : (
                <label className="relative block">
                  <span className="sr-only">Xedruo ID</span>
                  <User className="pointer-events-none absolute left-4 top-1/2 size-4 -translate-y-1/2 text-slate-500" />
                  <input
                    value={xedruoId}
                    onChange={(event) => setXedruoId(event.target.value)}
                    placeholder="Xedruo ID"
                    autoComplete="username"
                    required
                    className={inputClass}
                  />
                </label>
              )}

              <label className="relative block">
                <span className="sr-only">Password</span>
                <Lock className="pointer-events-none absolute left-4 top-1/2 size-4 -translate-y-1/2 text-slate-500" />
                <input
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  placeholder={authMode === "signup" ? "Password (8+ characters)" : "Your password"}
                  type={showPassword ? "text" : "password"}
                  autoComplete={authMode === "signup" ? "new-password" : "current-password"}
                  required
                  minLength={8}
                  className={cn(inputClass, "pr-12")}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((value) => !value)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  className="absolute right-2.5 top-1/2 grid size-9 -translate-y-1/2 place-items-center rounded-lg text-slate-500 transition hover:bg-[#047857]/5 hover:text-[#0F172A] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#047857]/40"
                >
                  {showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                </button>
              </label>

              <AnimatePresence initial={false}>
                {notice && (
                  <motion.p
                    role="status"
                    initial={{ opacity: 0, y: -4 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.2, ease: softEase }}
                    className="rounded-xl border border-[#047857]/20 bg-[#ECFDF5] px-3.5 py-2.5 text-[14px] leading-relaxed text-[#065F46]"
                  >
                    {notice}
                  </motion.p>
                )}
                {displayError && (
                  <motion.p
                    role="alert"
                    initial={{ opacity: 0, y: -4 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.2, ease: softEase }}
                    className="rounded-xl border border-[#B42225]/20 bg-[#B42225]/6 px-3.5 py-2.5 text-[14px] leading-relaxed text-[#8f1b1e]"
                  >
                    {displayError}
                    {displayError === "Account not found. Please create an account." && (
                      <button
                        type="button"
                        onClick={() => { changeAuthMode("signup"); setError(null); }}
                        className="mt-2 inline-flex items-center gap-1 text-sm font-bold text-[#047857] hover:underline"
                      >
                        Create an account <ArrowRight size={14} aria-hidden="true" />
                      </button>
                    )}
                  </motion.p>
                )}
              </AnimatePresence>

              <button
                type="submit"
                disabled={busy !== null}
                className={cn(
                  "group mt-1 flex h-[52px] w-full items-center justify-center gap-2 whitespace-nowrap rounded-[14px] bg-[#047857] text-[16px] font-semibold text-[#F8FAFC] shadow-[0_18px_36px_-22px_rgba(4,120,87,0.95)] transition hover:-translate-y-px hover:bg-[#065F46] active:translate-y-0 active:scale-[0.995] disabled:opacity-60",
                  focusRing,
                )}
              >
                {busy === "email" ? (
                  <Loader2 className="size-4 animate-spin" />
                ) : (
                  <>
                    {authMode === "signup" ? "Create my account" : "Sign in"}
                    <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" />
                  </>
                )}
              </button>
            </form>

            <p className="mt-5 flex items-start gap-1.5 text-[12.5px] leading-relaxed text-slate-500">
              <ShieldCheck className="mt-0.5 size-3.5 shrink-0" />
              Authentication is verified by Xedruo Central Auth. Sessions stay in an http-only cookie.
            </p>
          </section>
        </div>
      </DialogContent>
    </Dialog>
  );
}
