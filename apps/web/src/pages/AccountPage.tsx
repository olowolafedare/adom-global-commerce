import { useEffect, useState } from "react";
import { Toaster } from "sonner";
import {
  ArrowRight,
  ChevronRight,
  Clock,
  CreditCard,
  LayoutGrid,
  LogOut,
  Mail,
  MapPin,
  Phone,
  ShieldCheck,
  User,
} from "lucide-react";

import { AdomProvider, useAdom } from "@/context/adom";
import { api } from "@/lib/api";
import { formatNaira } from "@/lib/catalog";
import { cn } from "@/lib/utils";

export default function AccountPage() {
  const { user, signOut, authLoading, openAuth } = useAdom();
  const [customer, setCustomer] = useState<{
    id: string;
    name: string | null;
    email: string;
    phone: string | null;
    country: string | null;
    role: string;
  } | null>(null);
  const [orders, setOrders] = useState<{
    id: string;
    reference: string;
    stage: string;
    total: number;
    placedAt: string | null;
  }[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let alive = true;
    setLoading(true);
    setError(null);

    Promise.allSettled([
      api
        .customers()
        .then((result) => {
          if (alive) setCustomer(result.customer);
        }),
      api
        .orders()
        .then((result) => {
          if (alive) setOrders(result.orders);
        }),
    ])
      .catch(() => {
        if (alive) setError("Could not load your account details. Please try again.");
      })
      .finally(() => {
        if (alive) setLoading(false);
      });

    return () => {
      alive = false;
    };
  }, []);

  const handleSignOut = async () => {
    await signOut();
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F8FAFC]">
        <div className="flex flex-col items-center gap-3">
          <div className="grid size-12 place-items-center rounded-full bg-[#047857] text-[#FDE047]">
            <User className="size-6" />
          </div>
          <p className="font-medium text-slate-600">Loading your account…</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F8FAFC]">
        <div className="flex flex-col items-center gap-3 text-center px-6">
          <div className="grid size-12 place-items-center rounded-full bg-[#B42225]/10 text-[#B42225]">
            <ShieldCheck className="size-6" />
          </div>
          <h2 className="font-medium text-[#0F172A]">Something went wrong</h2>
          <p className="text-slate-600">{error}</p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="mt-5 flex h-11 items-center justify-center gap-2 rounded-full bg-[#047857] px-5 text-[15px] font-semibold text-[#F8FAFC] transition hover:bg-[#065F46]"
          >
            Reload
            <ArrowRight className="size-4" />
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-[#0F172A]">
      <Toaster
        position="top-center"
        closeButton
        toastOptions={{
          style: {
            background: "#047857",
            color: "#F8FAFC",
            border: "1px solid rgba(253,224,71,0.18)",
            borderRadius: "14px",
            fontSize: "13px",
          },
        }}
      />

      <header className="border-b border-[#047857]/10 bg-white">
        <div className="mx-auto max-w-[1240px] px-6 sm:px-10">
          <div className="flex h-16 items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="grid size-8 place-items-center rounded-full bg-[#047857] text-[#FDE047]">
                <User className="size-5" />
              </div>
              <div>
                <h1 className="font-display text-xl font-medium tracking-[-0.02em]">
                  Your account
                </h1>
                <p className="text-xs font-semibold uppercase tracking-[0.1em] text-[#047857]">
                  Adom customer profile
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => window.location.href = "/"}
              className="flex h-10 items-center gap-2 rounded-full border border-[#047857]/12 px-4 text-[14px] font-semibold text-[#047857] transition hover:bg-[#047857]/6"
            >
              <ArrowRight className="size-4" />
              Back to shop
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
                    {user?.avatarUrl ? (
                      <img
                        src={user.avatarUrl}
                        alt=""
                        className="size-10 rounded-2xl object-cover"
                      />
                    ) : (
                      <span className="text-sm font-bold text-[#0F172A]">
                        {(user?.name || user?.email).slice(0, 1).toUpperCase()}
                      </span>
                    )}
                  </div>
                  <div className="flex-1">
                    <p className="font-medium text-[#0F172A]">
                      {user?.name || "Adom member"}
                    </p>
                    <p className="text-sm text-slate-600">{user?.email}</p>
                    <p className="text-xs font-semibold uppercase tracking-[0.1em] text-[#047857]">
                      {user?.provider?.replace("_", " ").toUpperCase() ?? "customer"} account
                    </p>
                  </div>
                </div>

                {customer && (
                  <div className="pt-4 border-t border-[#047857]/10 space-y-3">
                    {customer.phone && (
                      <div className="flex items-center gap-3 text-sm text-slate-600">
                        <Phone className="size-4 shrink-0" />
                        <span>{customer.phone}</span>
                      </div>
                    )}
                    {customer.country && (
                      <div className="flex items-center gap-3 text-sm text-slate-600">
                        <MapPin className="size-4 shrink-0" />
                        <span>{customer.country}</span>
                      </div>
                    )}
                    <div className="flex items-center gap-3 text-sm text-slate-600">
                      <Mail className="size-4 shrink-0" />
                      <span>{customer.email}</span>
                    </div>
                    <div className="flex items-center gap-3 text-sm text-slate-600">
                      <CreditCard className="size-4 shrink-0" />
                      <span>
                        {customer.role === "admin" ? "Administrator" : "Customer"}
                      </span>
                    </div>
                  </div>
                )}
              </div>

              <div className="mt-6 flex items-center gap-3">
                <button
                  type="button"
                  onClick={handleSignOut}
                  className="flex h-11 items-center gap-2 rounded-xl border border-[#047857]/12 px-5 text-[15px] font-semibold text-[#B42225] transition hover:bg-[#B42225]/5 hover:text-[#B42225]"
                >
                  <LogOut className="size-4" />
                  Sign out
                </button>
              </div>
            </div>
          </div>

          <div className="col-span-full sm:col-span-1 lg:col-span-2">
            <div className="rounded-3xl border border-[#047857]/10 bg-white p-6 sm:p-8 shadow-sm">
              <div className="flex items-center justify-between mb-4">
                <h2 className="font-display text-lg font-medium tracking-[-0.02em] sm:text-xl">
                  Your orders
                </h2>
              </div>

              {orders.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-12 text-center">
                  <div className="grid size-16 place-items-center rounded-full border border-dashed border-[#047857]/25 text-slate-400">
                    <LayoutGrid className="size-6" />
                  </div>
                  <h3 className="mt-4 font-medium text-[#0F172A]">
                    No orders yet
                  </h3>
                  <p className="mt-1 text-sm text-slate-600">
                    Your first order will appear here once placed.
                  </p>
                  <button
                    type="button"
                    onClick={() => window.location.href = "/"}
                    className="mt-5 flex h-10 items-center justify-center gap-2 rounded-full bg-[#047857] px-5 text-[14px] font-semibold text-[#F8FAFC] transition hover:bg-[#065F46]"
                  >
                    Browse the catalogue
                    <ArrowRight className="size-4" />
                  </button>
                </div>
              ) : (
                <div className="space-y-3">
                  {orders.map((order) => (
                    <div
                      key={order.id}
                      className="flex items-center justify-between gap-4 rounded-xl border border-[#047857]/10 bg-[#F8FAFC]/50 p-3"
                    >
                      <div className="flex items-center gap-3">
                        <div className="grid size-8 place-items-center rounded-lg bg-[#ECFDF5] text-[#047857]">
                          <Clock className="size-4" />
                        </div>
                        <div className="flex-1">
                          <p className="font-medium text-sm text-[#0F172A]">
                            Order #{order.reference}
                          </p>
                          <p className="text-xs text-slate-500">
                            {order.placedAt
                              ? new Date(order.placedAt).toLocaleDateString(undefined, {
                                  month: "short",
                                  day: "numeric",
                                  year: "numeric",
                                })
                              : "Recently placed"}
                          </p>
                        </div>
                      </div>
                      <div className="text-right">
                        <p className="font-medium text-sm text-[#0F172A]">
                          {formatNaira(order.total)}
                        </p>
                        <span className={`text-xs font-semibold ${
                          order.stage === "delivered"
                            ? "text-[#047857]"
                            : order.stage === "cancelled"
                              ? "text-[#B42225]"
                              : "text-[#047857]"
                        }`}>
                          {order.stage.replace("_", " ").toUpperCase()}
                        </span>
                      </div>
                      <ChevronRight className="size-4 text-slate-400" />
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}
