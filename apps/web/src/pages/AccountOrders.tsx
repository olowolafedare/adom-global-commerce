import { useEffect, useState } from "react";
import { useNavigate } from "react-router";
import { useAdom } from "@/context/adom";
import { api } from "@/lib/api";
import { formatNaira } from "@/lib/catalog";

export default function AccountOrders() {
  const navigate = useNavigate();
  const [orders, setOrders] = useState<{
    id: string;
    reference: string;
    stage: string;
    total: number;
    placedAt: string | null;
    items?: { name: string; qty: number; lineTotal: number }[];
  }[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setLoading(true);
    api
      .orders()
      .then((result) => {
        setOrders(result.orders);
        setError(null);
      })
      .catch(() => {
        setError("Could not load your orders. Please try again.");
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
              <path d="M12 2v4m0 4v4m4-4v4M17 5l-5 5m0 0l-5-5m5 5l5-5" />
            </svg>
          </div>
          <p className="font-medium text-slate-600">Loading your orders…</p>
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
                My Orders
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
        {orders.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-12 text-center">
            <div className="grid size-16 place-items-center rounded-full border border-dashed border-[#047857]/25 text-slate-400">
              <svg className="size-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M12 2v4m0 4v4m4-4v4M17 5l-5 5m0 0l-5-5m5 5l5-5" />
              </svg>
            </div>
            <h3 className="mt-4 font-medium text-[#0F172A]">No orders yet</h3>
            <p className="mt-1 text-sm text-slate-600">
              Your orders will appear here once you place them.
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
            {orders.map((order) => (
              <div
                key={order.id}
                className="flex items-center justify-between gap-4 rounded-xl border border-[#047857]/10 bg-[#F8FAFC]/50 p-3"
              >
                <div className="flex items-center gap-3 flex-1">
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
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
