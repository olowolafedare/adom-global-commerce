import { useEffect, useState } from "react";
import { useNavigate } from "react-router";
import { useAdom } from "@/context/adom";
import { api } from "@/lib/api";

export default function AccountAddresses() {
  const navigate = useNavigate();
  const [addresses, setAddresses] = useState<{
    id: string;
    label: string;
    recipient: string | null;
    phone: string | null;
    address: string;
    city: string;
    region: string | null;
    country_code: string;
    is_default: boolean;
  }[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setLoading(true);
    api
      .addresses()
      .then((result) => {
        setAddresses(result.addresses);
        setError(null);
      })
      .catch(() => {
        setError("Could not load your addresses. Please try again.");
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
              <path d="M17.5 19c-1.1 0-2-.9-2-2h-1c0 1.1-.9 2-2 2H8c-1.1 0-2-.9-2-2c0-.4.1-.8.3-1l2-4c.4-.8 1.2-1.2 2.1-1.2h7c.9 0 1.7.4 2.1 1.2l2 4c.1.3.2.6.3 1c0 1.1-.9 2-2 2z" />
              <path d="M3 13h2v-2H3v2zm0 4h2v-2H3v2zm0-8h2V7H3v2z" />
            </svg>
          </div>
          <p className="font-medium text-slate-600">Loading your addresses…</p>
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
            <div className="flex items-center gap-3">
              <h1 className="font-display text-xl font-medium tracking-[-0.02em]">
                Addresses
              </h1>
            </div>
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
        {addresses.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-12 text-center">
            <div className="grid size-16 place-items-center rounded-full border border-dashed border-[#047857]/25 text-slate-400">
              <svg className="size-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M17.5 19c-1.1 0-2-.9-2-2h-1c0 1.1-.9 2-2 2H8c-1.1 0-2-.9-2-2c0-.4.1-.8.3-1l2-4c.4-.8 1.2-1.2 2.1-1.2h7c.9 0 1.7.4 2.1 1.2l2 4c.1.3.2.6.3 1c0 1.1-.9 2-2 2z" />
                <path d="M3 13h2v-2H3v2zm0 4h2v-2H3v2zm0-8h2V7H3v2z" />
              </svg>
            </div>
            <h3 className="mt-4 font-medium text-[#0F172A]">No saved addresses</h3>
            <p className="mt-1 text-sm text-slate-600">
              Add delivery addresses to speed up checkout.
            </p>
            <button
              type="button"
              onClick={handleContinueShopping}
              className="mt-5 flex h-10 items-center justify-center gap-2 rounded-full bg-[#047857] px-5 text-[14px] font-semibold text-[#F8FAFC] transition hover:bg-[#065F46]"
            >
              Continue Shopping
            </button>
          </div>
        ) : (
          <div className="space-y-3">
            {addresses.map((address) => (
              <div
                key={address.id}
                className="flex items-center justify-between gap-4 rounded-xl border border-[#047857]/10 bg-[#F8FAFC]/50 p-3"
              >
                <div className="flex-1">
                  <p className="font-medium text-sm text-[#0F172A]">
                    {address.label}
                  </p>
                  <p className="text-sm text-slate-600">{address.recipient}</p>
                  <p className="text-sm text-slate-600">{address.address}</p>
                  <p className="text-sm text-slate-600">
                    {address.city}, {address.region ?? ""} {address.country_code}
                  </p>
                  {address.phone && (
                    <p className="text-sm text-slate-600">{address.phone}</p>
                  )}
                  {address.is_default && (
                    <span className="text-xs font-semibold text-[#047857]">
                      Default
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
