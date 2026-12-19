"use client";

import { useEffect, useState, type FormEvent } from "react";
import { usePathname, useRouter } from "next/navigation";
import { ArrowRight, Eye, EyeOff, X } from "lucide-react";

import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { AdomMark, GoogleMark } from "./primitives";

export const OPEN_AUTH_EVENT = "adom:open-auth";

export function requestAuth() {
  window.dispatchEvent(new CustomEvent(OPEN_AUTH_EVENT));
}

function currentNext(pathname: string | null) {
  const search = typeof window !== "undefined" ? window.location.search : "";
  const next = `${pathname ?? "/"}${search}`;
  return next.startsWith("/") && !next.startsWith("//") && next.length <= 500
    ? next
    : "/";
}

type AuthMode = "sign-in" | "sign-up";

const REGISTRATION_COUNTRIES = [
  { code: "NG", name: "Nigeria", dialCode: "234" },
  { code: "GH", name: "Ghana", dialCode: "233" },
  { code: "KE", name: "Kenya", dialCode: "254" },
  { code: "ZA", name: "South Africa", dialCode: "27" },
  { code: "GB", name: "United Kingdom", dialCode: "44" },
  { code: "US", name: "United States", dialCode: "1" },
  { code: "CA", name: "Canada", dialCode: "1" },
  { code: "IN", name: "India", dialCode: "91" },
  { code: "AE", name: "UAE", dialCode: "971" },
];

export function AuthModal() {
  const pathname = usePathname();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const initialAuthError = typeof window !== "undefined"
    ? new URLSearchParams(window.location.search).get("auth_error")
    : null;
  const [mode, setMode] = useState<AuthMode>(
    () => (initialAuthError ? "sign-up" : "sign-in"),
  );
  const [error, setError] = useState(() => {
    if (
      initialAuthError &&
      initialAuthError !== "google_account_unlinked"
    ) {
      return "Account not found, Tap 'Create an account'";
    }
    return "";
  });
  const [busy, setBusy] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showUnlinkedNotice, setShowUnlinkedNotice] = useState(
    () => initialAuthError === "google_account_unlinked",
  );

  useEffect(() => {
    if (!initialAuthError) return;
    const url = new URL(window.location.href);
    url.searchParams.delete("auth_error");
    window.history.replaceState(
      window.history.state,
      "",
      `${url.pathname}${url.search}${url.hash}`,
    );
  }, [initialAuthError]);

  useEffect(() => {
    const onOpen = () => {
      setOpen(true);
      setError("");
      setMode("sign-in");
      setShowPassword(false);
      setShowUnlinkedNotice(false);
    };
    window.addEventListener(OPEN_AUTH_EVENT, onOpen);
    return () => window.removeEventListener(OPEN_AUTH_EVENT, onOpen);
  }, []);

  const next = currentNext(pathname);

  async function getApiError(response: Response) {
    const result = await response.json().catch(() => null);
    return result?.error || "We couldn't complete your request.";
  }

  async function continueWithGoogle() {
    setBusy(true);
    setError("");
    try {
      const target = next.startsWith("/") && !next.startsWith("//") ? next : "/";
      window.location.assign(`/auth/start?next=${encodeURIComponent(target)}`);
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : "We couldn't complete Google sign-in.",
      );
      setBusy(false);
    }
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      const formData = new FormData(event.currentTarget);
      const xedruoId = (formData.get("xedruoId") ?? "").toString().trim();
      const password = (formData.get("password") ?? "").toString();

      if (mode === "sign-in") {
        if (!xedruoId || !password) {
          throw new Error("Xedruo ID and password are required.");
        }
        const response = await fetch("/api/auth/login", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          credentials: "same-origin",
          body: JSON.stringify({ xedruoId, password }),
        });
        if (!response.ok) throw new Error(await getApiError(response));
        setOpen(false);
        await router.replace(next);
        router.refresh();
        return;
      }

      const name = (formData.get("name") ?? "").toString().trim();
      const countryCode = (formData.get("countryCode") ?? "NG")
        .toString()
        .toUpperCase();
      const phoneNumber = (formData.get("phoneNumber") ?? "").toString().trim();

      if (!password || password.length < 8 || password.length > 1024) {
        throw new Error("Password must be between 8 and 1024 characters.");
      }
      if (!countryCode || !phoneNumber) {
        throw new Error("Choose a country and enter a phone number.");
      }
      if (!name || name.length > 120) {
        throw new Error("Enter a valid display name.");
      }

      const registerResponse = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({
          phoneNumber,
          countryCode,
          password,
          displayName: name,
          returnTo: next,
        }),
      });
      if (!registerResponse.ok) throw new Error(await getApiError(registerResponse));

      const startResponse = await fetch("/api/auth/google/register/start", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({ returnTo: next }),
      });
      if (!startResponse.ok) throw new Error(await getApiError(startResponse));
      const { authorizationUrl } = await startResponse.json();
      if (
        typeof authorizationUrl !== "string" ||
        !authorizationUrl.startsWith("https://")
      ) {
        throw new Error(
          "We couldn't start Google linking. Please try again.",
        );
      }
      setOpen(false);
      window.location.assign(authorizationUrl);
    } catch (cause) {
      setError(
        cause instanceof Error ? cause.message : "We couldn't complete your request.",
      );
    } finally {
      setBusy(false);
    }
  }

  function changeMode() {
    setMode((current) => (current === "sign-in" ? "sign-up" : "sign-in"));
    setError("");
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent className="max-w-sm rounded-3xl border-[#DCE4D9] p-6 shadow-xl sm:max-w-sm">
        <DialogHeader className="items-center text-center sm:text-center">
          <AdomMark tone="dark" />
          <DialogTitle className="mt-2 font-display text-xl font-bold text-[#183B27]">
            {mode === "sign-up" ? "Create an account" : "Sign in to Adom"}
          </DialogTitle>
        </DialogHeader>

        {error && (
          <div
            className="mb-4 rounded-xl border border-red-200 bg-red-50/90 px-4 py-3 text-sm text-red-700"
            role="alert"
          >
            {error}
          </div>
        )}

        {showUnlinkedNotice && (
          <div
            className="mb-4 rounded-xl border border-blue-200 bg-blue-50/70 p-4"
            role="alert"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="font-semibold text-[#183B27]">Account not found</p>
                <button
                  type="button"
                  onClick={() => {
                    setMode("sign-up");
                    setShowUnlinkedNotice(false);
                  }}
                  className="mt-1 inline-flex items-center gap-1 text-sm font-bold text-[#065F46] hover:underline"
                >
                  Create an account <ArrowRight size={14} aria-hidden="true" />
                </button>
              </div>
              <button
                type="button"
                aria-label="Dismiss account not found notification"
                onClick={() => setShowUnlinkedNotice(false)}
                className="grid size-8 place-items-center rounded-lg text-slate-400 hover:bg-white hover:text-slate-700"
              >
                <X size={16} aria-hidden="true" />
              </button>
            </div>
          </div>
        )}

        {mode === "sign-in" ? (
          <>
            <button
              type="button"
              disabled={busy}
              onClick={continueWithGoogle}
              className="mt-2 inline-flex w-full items-center justify-center gap-3 rounded-full border border-[#DCE4D9] bg-white px-5 py-3 text-sm font-semibold text-[#183B27] shadow-sm transition disabled:opacity-60 hover:!border-[#065F46]/40 hover:!bg-[#EAF2E8]"
            >
              <GoogleMark className="size-5" />
              Continue with Google
            </button>

            <div className="relative my-4 text-center">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-[#DCE4D9]" />
              </div>
              <span className="relative bg-white px-3 text-[11px] font-semibold uppercase tracking-wider text-[#53665A]">
                or
              </span>
            </div>

            <form onSubmit={submit} className="space-y-3">
              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-[#53665A]">
                  Xedruo ID
                </label>
                <input
                  name="xedruoId"
                  required
                  autoComplete="username"
                  className="mt-1.5 h-10 w-full rounded-full border border-[#DCE4D9] bg-white px-4 py-2 text-sm outline-none focus:border-[#065F46]"
                  placeholder="Enter your Xedruo ID"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-[#53665A]">
                  Password
                </label>
                <div className="relative mt-1.5">
                  <input
                    name="password"
                    required
                    type={showPassword ? "text" : "password"}
                    autoComplete="current-password"
                    className="h-10 w-full rounded-full border border-[#DCE4D9] bg-white px-4 py-2 pr-12 text-sm outline-none focus:border-[#065F46]"
                    placeholder="Enter your password"
                  />
                  <button
                    type="button"
                    onClick={(e) => {
                      e.preventDefault();
                      setShowPassword((v) => !v);
                    }}
                    className="absolute inset-y-0 right-2 grid w-8 place-items-center text-[#53665A]"
                    aria-label={showPassword ? "Hide password" : "Show password"}
                  >
                    {showPassword ? (
                      <EyeOff className="size-4" aria-hidden="true" />
                    ) : (
                      <Eye className="size-4" aria-hidden="true" />
                    )}
                  </button>
                </div>
              </div>
              <button
                type="submit"
                disabled={busy}
                className="mt-2 inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#047857] px-5 py-3 text-sm font-semibold text-white transition disabled:opacity-60 hover:bg-[#065F46]"
              >
                {busy ? "Please wait…" : "Sign in"}
                {!busy && <ArrowRight size={16} strokeWidth={2.5} aria-hidden="true" />}
              </button>
            </form>
          </>
        ) : (
          <form onSubmit={submit} className="space-y-3">
            <div>
              <label className="block text-[11px] font-bold uppercase tracking-wider text-[#53665A]">
                Full name
              </label>
              <input
                name="name"
                required
                autoComplete="name"
                className="mt-1.5 h-10 w-full rounded-full border border-[#DCE4D9] bg-white px-4 py-2 text-sm outline-none focus:border-[#065F46]"
                placeholder="Enter your full name"
              />
            </div>
            <div className="grid grid-cols-[1.1fr_1.4fr] gap-2.5">
              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-[#53665A]">
                  Country
                </label>
                <select
                  name="countryCode"
                  required
                  defaultValue="NG"
                  className="mt-1.5 h-10 w-full rounded-full border border-[#DCE4D9] bg-white px-3 py-2 text-sm outline-none focus:border-[#065F46]"
                >
                  {REGISTRATION_COUNTRIES.map((c) => (
                    <option key={c.code} value={c.code}>
                      {c.name} (+{c.dialCode})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-[#53665A]">
                  Phone number
                </label>
                <input
                  name="phoneNumber"
                  required
                  type="tel"
                  autoComplete="tel"
                  className="mt-1.5 h-10 w-full rounded-full border border-[#DCE4D9] bg-white px-4 py-2 text-sm outline-none focus:border-[#065F46]"
                  placeholder="8012345678"
                />
              </div>
            </div>
            <div>
              <label className="block text-[11px] font-bold uppercase tracking-wider text-[#53665A]">
                Password
              </label>
              <div className="relative mt-1.5">
                <input
                  name="password"
                  required
                  minLength={8}
                  maxLength={1024}
                  type={showPassword ? "text" : "password"}
                  autoComplete="new-password"
                  className="h-10 w-full rounded-full border border-[#DCE4D9] bg-white px-4 py-2 pr-12 text-sm outline-none focus:border-[#065F46]"
                  placeholder="Create a password (min. 8 characters)"
                />
                <button
                  type="button"
                  onClick={(e) => {
                    e.preventDefault();
                    setShowPassword((v) => !v);
                  }}
                  className="absolute inset-y-0 right-2 grid w-8 place-items-center text-[#53665A]"
                  aria-label={showPassword ? "Hide password" : "Show password"}
                >
                  {showPassword ? (
                    <EyeOff className="size-4" aria-hidden="true" />
                  ) : (
                    <Eye className="size-4" aria-hidden="true" />
                  )}
                </button>
              </div>
            </div>
            <button
              type="submit"
              disabled={busy}
              className="mt-2 inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#047857] px-5 py-3 text-sm font-semibold text-white transition disabled:opacity-60 hover:bg-[#065F46]"
            >
              {busy ? "Please wait…" : "Create an account"}
              {!busy && <ArrowRight size={16} strokeWidth={2.5} aria-hidden="true" />}
            </button>
          </form>
        )}

        <p className="mt-4 text-center text-sm font-medium text-[#53665A]">
          {mode === "sign-up" ? (
            <>
              Already have an account?{" "}
              <button
                type="button"
                onClick={changeMode}
                className="font-bold text-[#065F46] hover:underline"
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
                className="font-bold text-[#065F46] hover:underline"
              >
                Create an account
              </button>
            </>
          )}
        </p>

        <p className="mt-4 text-center text-xs leading-relaxed text-[#91A096]">
          Sign-in is handled by Xedruo Central Auth. New accounts require a Google
          link to complete.
        </p>
      </DialogContent>
    </Dialog>
  );
}
