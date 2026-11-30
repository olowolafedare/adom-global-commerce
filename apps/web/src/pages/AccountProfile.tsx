import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router";
import { useAdom } from "@/context/adom";
import { api } from "@/lib/api";
import { formatNaira } from "@/lib/catalog";

export default function AccountProfile() {
  const { user } = useAdom();
  const navigate = useNavigate();
  const [customer, setCustomer] = useState<{
    id: string;
    name: string | null;
    email: string;
    phone: string | null;
    country: string | null;
    role: string;
  } | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setLoading(true);
    api
      .customers()
      .then((result) => {
        setCustomer(result.customer);
        setError(null);
      })
      .catch(() => {
        setError("Could not load your profile. Please try again.");
      })
      .finally(() => setLoading(false));
  }, []);

  const handleContinueShopping = () => {
    navigate("/");
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F8FAFC]">
        <div className="flex flex-col items-center gap-3">
          <div className="grid size-12 place-items-center rounded-full bg-[#047857] text-[#FDE047]">
            <svg className="size-6 text-[#047857]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M19 21v-2a4 4 0 00-4-4H9a4 4 0 00-4 4v2" />
              <circle cx="12" cy="7" r="4" />
            </svg>
          </div>
          <p className="font-medium text-slate-600">Loading your profile…</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F8FAFC]">
        <div className="flex flex-col items-center gap-3 text-center px-6">
          <p className="text-slate-600">{error}</p>
          <button
            type="button"
            onClick={handleContinueShopping}
            className="mt-5 flex h-11 items-center justify-center gap-2 rounded-full bg-[#047857] px-5 text-[15px] font-semibold text-[#F8FAFC] transition hover:bg-[#065F46]"
          >
            Continue Shopping
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-[#0F172A]">
      <header className="border-b border-[#047857]/10 bg-white">
        <div className="mx-auto max-w-[1240px] px-6 sm:px-10">
          <div className="flex h-16 items-center justify-between">
            <button
              type="button"
              onClick={handleContinueShopping}
              className="flex h-10 items-center gap-2 rounded-full border border-[#047857]/12 px-4 text-[14px] font-semibold text-[#047857] transition hover:bg-[#047857]/6"
            >
              Continue Shopping
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-[1240px] px-6 sm:px-10 py-10">
        <section className="grid gap-6 sm:grid-cols-4 lg:gap-8">
          <div className="col-span-full sm:col-span-3 lg:col-span-2">
            <div className="rounded-3xl border border-[#047857]/10 bg-white p-6 sm:p-8 shadow-sm">
              <h2 className="mb-4 font-display text-lg font-medium tracking-[-0.02em] sm:text-xl">
                Profile
              </h2>
              <div className="space-y-4">
                <div className="flex items-start gap-4">
                  <div className="grid size-10 place-items-center rounded-2xl bg-[#ECFDF5] text-[#047857] shrink-0">
                    <span className="text-sm font-bold text-[#0F172A]">
                      {(user?.name || user?.email).slice(0, 1).toUpperCase()}
                    </span>
                  </div>
                  <div className="flex-1">
                    <p className="font-medium text-[#0F172A]">
                      {user?.name || "Adom member"}
                    </p>
                    <p className="text-sm text-slate-600">{user?.email}</p>
                    <p className="text-xs font-semibold uppercase tracking-[0.1em] text-[#047857]">
                      {(user?.provider ?? "customer").replace("_", " ").toUpperCase()} account
                    </p>
                  </div>
                </div>

                {customer && (
                  <div className="pt-4 border-t border-[#047857]/10 space-y-3">
                    {customer.phone && (
                      <div className="flex items-center gap-3 text-sm text-slate-600">
                        <svg className="size-4 shrink-0" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                          <path d="M22 16.92v3a2 2 0 01-2.18 2 19.79 19.79 0 01-8.63-3.07 19.5 19.5 0 01-6-6 19.79 19.79 0 01-3.07-8.67A2 2 0 014.11 2h3a2 2 0 012 1.72 12.84 12.84 0 00.7 2.81 2 2 0 01-.45 2.11L8.09 9.91a16 16 0 006 6l1.27-1.27a2 2 0 011.11-.45 17 17 0 012.81.7 2 2 0 01-.45 2.11L16.88 14H22z" />
                        </svg>
                        <span>{customer.phone}</span>
                      </div>
                    )}
                    {customer.country && (
                      <div className="flex items-center gap-3 text-sm text-slate-600">
                        <svg className="size-4 shrink-0" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                          <path d="M21 10c0 7-3 9-3 9H9s-3-2-3-9" />
                          <path d="M3 3v12a2 2 0 002 2h12a2 2 0 002-2V3" />
                        </svg>
                        <span>{customer.country}</span>
                      </div>
                    )}
                    <div className="flex items-center gap-3 text-sm text-slate-600">
                      <svg className="size-4 shrink-0" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                        <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z" />
                        <polyline points="22,6 12,13 2,6" />
                      </svg>
                      <span>{customer.email}</span>
                    </div>
                    <div className="flex items-center gap-3 text-sm text-slate-600">
                      <svg className="size-4 shrink-0" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                        <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
                        <circle cx="12" cy="12" r="3" />
                      </svg>
                      <span>
                        {customer.role === "admin" ? "Administrator" : "Customer"}
                      </span>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}
