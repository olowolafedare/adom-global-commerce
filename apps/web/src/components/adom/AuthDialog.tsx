"use client";

import { useEffect, useState, type FormEvent } from "react";
import { ArrowRight, Eye, EyeOff, X } from "lucide-react";

import { useAdom } from "@/context/adom";
import { cn } from "@/lib/utils";

const REGISTRATION_COUNTRIES = [
  { code: "NG", name: "Nigeria", dialCode: "234" },
  { code: "GH", name: "Ghana", dialCode: "233" },
  { code: "KE", name: "Kenya", dialCode: "254" },
  { code: "ZA", name: "South Africa", dialCode: "27" },
  { code: "GB", name: "United Kingdom", dialCode: "44" },
  { code: "US", name: "United States", dialCode: "1" },
  { code: "CA", name: "Canada", dialCode: "1" },
  { code: "IN", name: "India", dialCode: "91" },
  { code: "AE", name: "United Arab Emirates", dialCode: "971" },
] as const;

const COUNTRY_DIAL_CODES: Record<string, string> = {
  NG: "234",
  GH: "233",
  KE: "254",
  ZA: "27",
  GB: "44",
  US: "1",
  CA: "1",
  IN: "91",
  AE: "971",
};

function stripNonDigits(value: string): string {
  return value.replace(/\D/g, "");
}

function normalizeRegistrationPhone(
  phoneNumber: string,
  countryCode: string,
): string {
  const digits = stripNonDigits(phoneNumber);
  if (!digits) return phoneNumber;

  const dialCode = COUNTRY_DIAL_CODES[countryCode];
  if (!dialCode) return phoneNumber;

  const internationalPrefix = "+" + dialCode;
  if (digits.startsWith(dialCode) && digits.length > dialCode.length) {
    return "+" + digits;
  }

  if (digits.startsWith("0")) {
    return "+" + dialCode + digits.slice(1);
  }

  return "+" + dialCode + digits;
}

const inputClass =
  "mt-1.5 h-[50px] w-full rounded-xl border border-[#047857]/12 bg-white px-4 text-sm font-normal text-[#0F172A] outline-none transition placeholder:text-slate-400 focus:border-[#047857] focus:ring-4 focus:ring-[#047857]/20";

const selectClass =
  "mt-1.5 h-[50px] w-full rounded-xl border border-[#047857]/12 bg-white px-2.5 text-sm font-normal text-[#0F172A] outline-none transition focus:border-[#047857] focus:ring-4 focus:ring-[#047857]/20";

export function AuthDialog() {
  const {
    authOpen,
    closeAuth,
    authMode,
    changeAuthMode,
    signIn,
    signUp,
    signInWithGoogle,
    signUpWithGoogle,
    authError,
    authNext,
  } = useAdom();

  const [xedruoId, setXedruoId] = useState("");
  const [name, setName] = useState("");
  const [countryCode, setCountryCode] = useState("NG");
  const [phoneNumber, setPhoneNumber] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [showUnlinkedNotice, setShowUnlinkedNotice] = useState(
    authError === "google_account_unlinked",
  );

  useEffect(() => {
    if (!authError) return;
    const url = new URL(window.location.href);
    url.searchParams.delete("auth_error");
    window.history.replaceState(
      window.history.state,
      "",
      `${url.pathname}${url.search}${url.hash}`,
    );
  }, [authError]);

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

  const visibleError =
    error || authErrorMessage;

  async function continueWithGoogle() {
    setBusy(true);
    setError("");
    try {
      if (authMode === "signup") {
        await signUpWithGoogle(authNext ?? undefined);
      } else {
        await signInWithGoogle(authNext ?? undefined);
      }
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : "We couldn't complete Google sign-in",
      );
      setBusy(false);
    }
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      if (authMode === "signin") {
        await signIn(xedruoId, password);
        return;
      }

      await signUp(name, normalizeRegistrationPhone(phoneNumber, countryCode), countryCode, password);
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : "We couldn't complete your request",
      );
    } finally {
      setBusy(false);
    }
  }

  function changeMode() {
    changeAuthMode(authMode === "signin" ? "signup" : "signin");
    setError("");
  }

  if (!authOpen) return null;

  return (
    <div
      className="fixed inset-0 z-[80] flex items-start justify-center overflow-y-auto bg-[#0F172A]/60 p-4 py-10 backdrop-blur-sm sm:items-center"
      role="dialog"
      aria-modal="true"
      aria-label={authMode === "signup" ? "Create an account" : "Sign in"}
      onClick={closeAuth}
    >
      <div
        className="w-full max-w-[480px] rounded-[32px] border border-[#047857]/80 bg-white p-7 sm:p-10 shadow-[0_24px_60px_-15px_rgba(4,120,87,0.14)]"
        onClick={(event) => event.stopPropagation()}
      >
      {/* Eyebrow */}
      <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#047857]">
        Welcome to Adom
      </p>

      {/* Main Title */}
      <h2 className="mt-2 text-2xl font-extrabold tracking-tight text-[#0F172A] sm:text-[32px]">
        {authMode === "signup" ? "Create an account" : "Sign in"}
      </h2>

      {/* Supporting Text */}
      <p className="mt-2 text-sm leading-relaxed text-[#64748B]">
        {authMode === "signup"
          ? "Create your Adom account for shopping and deliveries."
          : "Continue securely with Google."}
      </p>

      {/* Error alert */}
      {visibleError && (
        <div
          role="alert"
          className="mt-4 rounded-xl border border-red-200 bg-red-50/90 px-4 py-3 text-sm font-medium text-red-700"
        >
          {visibleError}
        </div>
      )}

      {/* Unlinked notice */}
      {showUnlinkedNotice && (
        <div
          role="alert"
          className="mt-4 rounded-xl border border-blue-200 bg-blue-50/70 p-4"
        >
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="font-semibold text-[#0F172A]">Account not found</p>
              <button
                type="button"
                onClick={() => {
                  changeAuthMode("signup");
                  setShowUnlinkedNotice(false);
                }}
                className="mt-1 inline-flex items-center gap-1 text-sm font-bold text-[#047857] hover:underline"
              >
                Create an account <ArrowRight size={14} aria-hidden="true" />
              </button>
            </div>
            <button
              type="button"
              aria-label="Dismiss account not found notification"
              onClick={() => setShowUnlinkedNotice(false)}
              className="grid size-8 place-items-center rounded-lg text-slate-400 hover:bg-[#F8FAFC] hover:text-slate-700"
            >
              <X size={16} aria-hidden="true" />
            </button>
          </div>
        </div>
      )}

      {/* Google Authentication Button — sign-in only (hidden on create account) */}
      {authMode !== "signup" && (
        <>
          <div className="mt-6">
            <button
              type="button"
              disabled={busy}
              onClick={continueWithGoogle}
              className={`group flex h-[52px] w-full items-center justify-center gap-3 rounded-2xl border border-[#047857]/12 bg-white px-5 text-sm font-semibold text-[#0F172A] shadow-sm transition hover:border-[#047857]/25 hover:bg-[#F8FAFC]/80 active:scale-[0.99] disabled:opacity-60`}
            >
              <svg aria-hidden="true" viewBox="0 0 24 24" className="h-5 w-5 shrink-0">
                <path
                  fill="#4285F4"
                  d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.09-1.92 3.27-4.74 3.27-8.1Z"
                />
                <path
                  fill="#34A853"
                  d="M12 23c2.97 0 5.46-.98 7.28-2.65l-3.57-2.77c-.99.66-2.25 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.15v2.84A11 11 0 0 0 12 23Z"
                />
                <path
                  fill="#FBBC05"
                  d="M5.84 14.11A6.6 6.6 0 0 1 5.5 12c0-.73.13-1.43.34-2.11V7.05H2.15A11 11 0 0 0 1 12c0 1.78.43 3.46 1.15 4.95l3.69-2.84Z"
                />
                <path
                  fill="#EA4335"
                  d="M12 5.36c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1a11 11 0 0 0-9.85 6.05l3.69 2.84C6.71 7.29 9.14 5.36 12 5.36Z"
                />
              </svg>
              <span>Continue with Google</span>
            </button>
          </div>

          {/* OR Divider */}
          <div className="relative my-6 text-center">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-[#047857]/10" />
            </div>
            <span className="relative bg-white px-3 text-xs font-semibold uppercase tracking-wider text-[#94A3B8]">
              or
            </span>
          </div>
        </>
      )}

      {/* Credential Form */}
      {(authMode === "signup") ? (
        <form onSubmit={submit} className="space-y-4">
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-[#047857]">
              Full name
            </label>
            <input
              required
              autoComplete="name"
              value={name}
              onChange={(event) => setName(event.target.value)}
              placeholder="Enter your full name"
              className={inputClass}
            />
          </div>

          <div className="grid grid-cols-[1.1fr_1.4fr] gap-2.5">
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-[#047857]">
                Country
              </label>
              <select
                required
                value={countryCode}
                onChange={(event) => setCountryCode(event.target.value)}
                className={selectClass}
              >
                {REGISTRATION_COUNTRIES.map((country) => (
                  <option key={country.code} value={country.code}>
                    {country.name} (+{country.dialCode})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-[#047857]">
                Phone number
              </label>
              <input
                required
                type="tel"
                autoComplete="tel"
                value={phoneNumber}
                onChange={(event) => setPhoneNumber(event.target.value)}
                placeholder={countryCode === "NG" ? "8012345678" : "Phone number"}
                className={inputClass.replace(" px-4", " px-3.5")}
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-[#047857]">
              Password
            </label>
            <div className="relative mt-1.5">
              <input
                required
                minLength={8}
                maxLength={1024}
                type={showPassword ? "text" : "password"}
                autoComplete="new-password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                placeholder="Create a password (min. 8 characters)"
                className={cn(inputClass, "pr-12")}
              />
              <button
                type="button"
                onClick={() => setShowPassword((visible) => !visible)}
                aria-label={showPassword ? "Hide password" : "Show password"}
                className="absolute inset-y-0 right-0 grid w-12 place-items-center text-slate-400 hover:text-slate-700"
              >
                {showPassword ? (
                  <EyeOff size={18} aria-hidden="true" />
                ) : (
                  <Eye size={18} aria-hidden="true" />
                )}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={busy}
            className="mt-2 flex h-[50px] w-full items-center justify-center gap-2 rounded-xl bg-[#047857] px-5 text-sm font-bold text-white shadow-md shadow-[#047857]/20 transition hover:bg-[#065F46] active:scale-[0.99] disabled:opacity-60"
          >
            {busy ? "Please wait..." : "Create an account"}
            {!busy && <ArrowRight size={16} strokeWidth={2.5} aria-hidden="true" />}
          </button>
        </form>
      ) : (
        <form onSubmit={submit} className="space-y-4">
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-[#047857]">
              Xedruo ID
            </label>
            <input
              required
              autoComplete="username"
              value={xedruoId}
              onChange={(event) => setXedruoId(event.target.value)}
              placeholder="Enter your Xedruo ID"
              className={inputClass}
            />
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-[#047857]">
              Password
            </label>
            <div className="relative mt-1.5">
              <input
                required
                minLength={8}
                maxLength={1024}
                type={showPassword ? "text" : "password"}
                autoComplete="current-password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                placeholder="Enter your password"
                className={cn(inputClass, "pr-12")}
              />
              <button
                type="button"
                onClick={() => setShowPassword((visible) => !visible)}
                aria-label={showPassword ? "Hide password" : "Show password"}
                className="absolute inset-y-0 right-0 grid w-12 place-items-center text-slate-400 hover:text-slate-700"
              >
                {showPassword ? (
                  <EyeOff size={18} aria-hidden="true" />
                ) : (
                  <Eye size={18} aria-hidden="true" />
                )}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={busy}
            className="mt-2 flex h-[50px] w-full items-center justify-center gap-2 rounded-xl bg-[#047857] px-5 text-sm font-bold text-white shadow-md shadow-[#047857]/20 transition hover:bg-[#065F46] active:scale-[0.99] disabled:opacity-60"
          >
            {busy ? "Please wait..." : "Sign in"}
            {!busy && <ArrowRight size={16} strokeWidth={2.5} aria-hidden="true" />}
          </button>
        </form>
      )}

      {/* Switch mode footer */}
      <p className="mt-6 text-center text-sm font-medium text-[#64748B]">
        {authMode === "signup" ? (
          <>
            Already have an account?{" "}
            <button
              type="button"
              onClick={changeMode}
              className="font-bold text-[#047857] hover:underline"
            >
              Sign in
            </button>
          </>
        ) : (
          <>
            New to Adom?{" "}
            <button
              type="button"
              onClick={changeMode}
              className="font-bold text-[#047857] hover:underline"
            >
              Create an account
            </button>
          </>
        )}
      </p>
      </div>
    </div>
  );
}
