import { useEffect, useState, type ReactNode } from "react";
import { useNavigate } from "react-router";
import { Toaster } from "sonner";
import {
  ArrowRight,
  BarChart3,
  ChevronRight,
  ClipboardList,
  LogOut,
  Package,
  RefreshCw,
  ShieldCheck,
  Store,
  UserRound,
  Users,
  Wallet,
  type LucideIcon,
} from "lucide-react";

import { AuthDialog } from "@/components/adom/AuthDialog";
import { AdomMark } from "@/components/adom/primitives";
import { AdminOrders } from "@/components/admin/AdminOrders";
import { AdminProducts } from "@/components/admin/AdminProducts";
import { AdminProfile } from "@/components/admin/AdminProfile";
import { EmptyState, Panel, StatusPill } from "@/components/admin/ui";
import { useAdom } from "@/context/adom";
import { api, type ApiAdminOrder, type ApiAdminStats } from "@/lib/api";
import { formatNaira } from "@/lib/catalog";
import { cn } from "@/lib/utils";

type View = "overview" | "orders" | "products" | "profile";

const NAV: { id: View; label: string; icon: LucideIcon }[] = [
  { id: "overview", label: "Overview", icon: BarChart3 },
  { id: "orders", label: "Orders", icon: ClipboardList },
  { id: "products", label: "Catalogue", icon: Package },
  { id: "profile", label: "Profile", icon: UserRound },
];

const formatDate = (value: string) => {
  if (!value) return "Unknown date";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Unknown date";
  return date.toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
  });
};

function LoadingScreen() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-[#F8FAFC]">
      <div className="flex flex-col items-center gap-3">
        <div className="grid size-12 place-items-center rounded-full bg-[#047857] text-[#FDE047]">
          <ShieldCheck className="size-6" />
        </div>
        <p className="font-medium text-slate-600">Checking your access…</p>
      </div>
    </div>
  );
}

function AccessScreen({
  title,
  body,
  actions,
}: {
  title: string;
  body: string;
  actions: ReactNode;
}) {
  return (
    <div className="flex min-h-screen items-center justify-center bg-[#F8FAFC] px-6 text-[#0F172A]">
      <section className="w-full max-w-md rounded-3xl border border-[#047857]/10 bg-white p-8 text-center shadow-xl">
        <div className="mx-auto grid size-14 place-items-center rounded-2xl bg-[#047857] text-[#FDE047]">
          <ShieldCheck className="size-7" />
        </div>
        <p className="mt-5 text-xs font-semibold uppercase tracking-[0.2em] text-[#047857]">
          Adom admin
        </p>
        <h1 className="mt-2 font-display text-2xl tracking-[-0.02em]">{title}</h1>
        <p className="mt-2 text-sm leading-relaxed text-slate-600">{body}</p>
        <div className="mt-6 flex flex-col gap-2">{actions}</div>
      </section>
    </div>
  );
}

function Overview({
  onViewOrders,
  onViewProducts,
}: {
  onViewOrders: () => void;
  onViewProducts: () => void;
}) {
  const [data, setData] = useState<{
    stats: ApiAdminStats;
    recentOrders: ApiAdminOrder[];
  } | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    let alive = true;
    api
      .adminOverview()
      .then((result) => {
        if (!alive) return;
        setData(result);
        setError(null);
      })
      .catch((cause) => {
        if (!alive) return;
        setError(
          cause instanceof Error ? cause.message : "Could not load the operations overview.",
        );
      })
      .finally(() => {
        if (alive) setLoading(false);
      });
    return () => {
      alive = false;
    };
  }, [refreshKey]);

  const stats = data?.stats;
  const cards = stats
    ? [
        {
          label: "Revenue",
          value: formatNaira(stats.revenue),
          note: "All non-cancelled orders",
          icon: Wallet,
        },
        {
          label: "Orders",
          value: stats.orders,
          note: `${stats.openOrders} awaiting fulfilment`,
          icon: ClipboardList,
        },
        {
          label: "Customers",
          value: stats.customers,
          note: "Registered Adom accounts",
          icon: Users,
        },
        {
          label: "Live products",
          value: `${stats.liveProducts}/${stats.products}`,
          note: "Published in the catalogue",
          icon: Package,
        },
      ]
    : [];

  return (
    <section>
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-2xl tracking-[-0.02em] sm:text-[28px]">
            Operations overview
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            A live read on orders, revenue and the storefront catalogue.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setLoading(true);
            setRefreshKey((value) => value + 1);
          }}
          disabled={loading}
          className="flex h-10 w-fit items-center gap-2 rounded-full border border-[#047857]/15 bg-white px-4 text-[14px] font-semibold text-[#047857] transition hover:bg-[#047857]/6 disabled:cursor-not-allowed disabled:opacity-60"
        >
          <RefreshCw className={cn("size-4", loading && "animate-spin")} />
          Refresh
        </button>
      </div>

      {loading && !data ? (
        <>
          <div className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {Array.from({ length: 4 }).map((_, index) => (
              <div
                key={index}
                className="h-[132px] animate-pulse rounded-3xl border border-[#047857]/10 bg-white shadow-sm"
              />
            ))}
          </div>
          <div className="mt-6 h-72 animate-pulse rounded-3xl border border-[#047857]/10 bg-white shadow-sm" />
        </>
      ) : error ? (
        <Panel className="mt-6 text-center">
          <p className="text-sm font-medium text-[#B42225]">{error}</p>
          <button
            type="button"
            onClick={() => {
              setLoading(true);
              setRefreshKey((value) => value + 1);
            }}
            className="mt-4 h-10 rounded-full bg-[#047857] px-4 text-sm font-semibold text-white transition hover:bg-[#065F46]"
          >
            Try again
          </button>
        </Panel>
      ) : data && stats ? (
        <>
          <div className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {cards.map((card) => {
              const Icon = card.icon;
              return (
                <div
                  key={card.label}
                  className="rounded-3xl border border-[#047857]/10 bg-white p-5 shadow-sm"
                >
                  <div className="flex items-center justify-between">
                    <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-slate-500">
                      {card.label}
                    </p>
                    <span className="grid size-8 place-items-center rounded-xl bg-[#ECFDF5] text-[#047857]">
                      <Icon className="size-4" />
                    </span>
                  </div>
                  <p className="mt-3 font-display text-[26px] leading-none tracking-[-0.03em]">
                    {card.value}
                  </p>
                  <p className="mt-2 text-xs text-slate-500">{card.note}</p>
                </div>
              );
            })}
          </div>

          <div className="mt-6 grid gap-6 xl:grid-cols-[minmax(0,1fr)_340px]">
            <Panel>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="font-display text-lg font-medium tracking-[-0.02em]">
                    Recent orders
                  </h2>
                  <p className="mt-0.5 text-sm text-slate-600">
                    The latest checkouts across the store.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={onViewOrders}
                  className="flex h-9 items-center gap-1.5 rounded-full border border-[#047857]/15 px-3.5 text-[13px] font-semibold text-[#047857] transition hover:bg-[#047857]/6"
                >
                  View all
                  <ArrowRight className="size-3.5" />
                </button>
              </div>

              {data.recentOrders.length === 0 ? (
                <EmptyState
                  icon={ClipboardList}
                  title="No orders yet"
                  body="When a customer checks out, their order will show up here."
                />
              ) : (
                <ul className="mt-4 divide-y divide-[#047857]/8">
                  {data.recentOrders.map((order) => (
                    <li
                      key={order.id}
                      className="flex flex-wrap items-center justify-between gap-3 py-3.5"
                    >
                      <div className="min-w-0">
                        <p className="truncate font-medium text-[#0F172A]">
                          #{order.reference}
                        </p>
                        <p className="truncate text-xs text-slate-500">
                          {order.customer.name || order.customer.email || "Adom customer"}
                          {order.createdAt ? ` · ${formatDate(order.createdAt)}` : ""}
                        </p>
                      </div>
                      <div className="flex items-center gap-3">
                        <span className="text-sm font-semibold text-[#0F172A]">
                          {formatNaira(order.total)}
                        </span>
                        <StatusPill status={order.status} />
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </Panel>

            <Panel>
              <h2 className="font-display text-lg font-medium tracking-[-0.02em]">
                Storefront
              </h2>
              <p className="mt-0.5 text-sm text-slate-600">
                What shoppers can see right now.
              </p>
              <dl className="mt-4 space-y-3">
                <div className="flex items-center justify-between gap-3">
                  <dt className="text-sm text-slate-600">Live products</dt>
                  <dd className="font-semibold text-[#0F172A]">{stats.liveProducts}</dd>
                </div>
                <div className="flex items-center justify-between gap-3">
                  <dt className="text-sm text-slate-600">Draft products</dt>
                  <dd className="font-semibold text-[#0F172A]">
                    {Math.max(0, stats.products - stats.liveProducts)}
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-3">
                  <dt className="text-sm text-slate-600">Registered customers</dt>
                  <dd className="font-semibold text-[#0F172A]">{stats.customers}</dd>
                </div>
                <div className="flex items-center justify-between gap-3">
                  <dt className="text-sm text-slate-600">Open orders</dt>
                  <dd className="font-semibold text-[#0F172A]">{stats.openOrders}</dd>
                </div>
              </dl>
              <button
                type="button"
                onClick={onViewProducts}
                className="mt-5 flex h-10 w-full items-center justify-center gap-2 rounded-xl bg-[#047857] text-sm font-semibold text-[#F8FAFC] transition hover:bg-[#065F46]"
              >
                Manage catalogue
                <ArrowRight className="size-4" />
              </button>
              <p className="mt-3 text-xs leading-relaxed text-slate-500">
                Draft products stay hidden from the storefront until you publish them.
              </p>
            </Panel>
          </div>
        </>
      ) : null}
    </section>
  );
}

export default function AdminPage() {
  const { user, authLoading, openAuth, signOut } = useAdom();
  const navigate = useNavigate();
  const [view, setView] = useState<View>("overview");

  const handleSignOut = async () => {
    await signOut();
    navigate("/");
  };

  if (authLoading) return <LoadingScreen />;

  if (!user) {
    return (
      <>
        <AccessScreen
          title="Sign in to continue"
          body="The admin console is available to Adom administrators. Sign in with the account that has been granted access."
          actions={
            <>
              <button
                type="button"
                onClick={() => openAuth("signin", "/admin")}
                className="flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#047857] text-[15px] font-semibold text-[#F8FAFC] transition hover:bg-[#065F46]"
              >
                Sign in
                <ArrowRight className="size-4" />
              </button>
              <button
                type="button"
                onClick={() => navigate("/")}
                className="flex h-11 w-full items-center justify-center rounded-xl border border-[#047857]/12 text-[14.5px] font-semibold text-[#047857] transition hover:bg-[#047857]/6"
              >
                Back to shop
              </button>
            </>
          }
        />
        <AuthDialog />
      </>
    );
  }

  if (user.role !== "admin") {
    return (
      <AccessScreen
        title="Administrator access required"
        body="This account is signed in as a customer, so the operations console is off limits. Use an administrator account to continue."
        actions={
          <button
            type="button"
            onClick={() => navigate("/")}
            className="flex h-11 w-full items-center justify-center rounded-xl bg-[#047857] text-[15px] font-semibold text-[#F8FAFC] transition hover:bg-[#065F46]"
          >
            Back to shop
          </button>
        }
      />
    );
  }

  const initial = (user.name || user.email || "A").slice(0, 1).toUpperCase();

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

      <div className="mx-auto flex min-h-screen max-w-[1500px] flex-col lg:flex-row">
        <aside className="sticky top-0 z-30 flex flex-col border-b border-[#047857]/10 bg-white/95 backdrop-blur lg:static lg:z-auto lg:h-screen lg:w-[264px] lg:shrink-0 lg:border-b-0 lg:border-r lg:bg-white lg:backdrop-blur-none">
          <div className="flex items-center justify-between gap-3 px-4 py-3 sm:px-5 lg:px-6 lg:py-6">
            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={() => navigate("/")}
                aria-label="Adom storefront"
                className="shrink-0"
              >
                <AdomMark tone="dark" />
              </button>
              <span className="rounded-full bg-[#ECFDF5] px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.14em] text-[#047857]">
                Admin
              </span>
            </div>
            <button
              type="button"
              onClick={() => setView("profile")}
              aria-label="Open your admin profile"
              className="grid size-9 shrink-0 place-items-center rounded-full bg-[#047857] text-[12px] font-bold text-[#FDE047] lg:hidden"
            >
              {initial}
            </button>
          </div>

          <nav className="flex gap-1 overflow-x-auto px-3 pb-2 lg:flex-col lg:overflow-visible lg:px-4 lg:pb-0">
            {NAV.map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setView(item.id)}
                  aria-current={view === item.id ? "page" : undefined}
                  className={cn(
                    "flex h-9 shrink-0 items-center gap-2 rounded-xl px-3 text-[13.5px] font-medium transition lg:h-10 lg:w-full lg:gap-2.5 lg:text-[14px]",
                    view === item.id
                      ? "bg-[#047857] text-[#F8FAFC] shadow-sm"
                      : "text-slate-600 hover:bg-[#047857]/6 hover:text-[#0F172A]",
                  )}
                >
                  <Icon className="size-4 shrink-0" />
                  {item.label}
                </button>
              );
            })}
          </nav>

          <div className="flex items-center justify-between gap-3 border-t border-[#047857]/8 px-4 py-2.5 lg:hidden">
            <button
              type="button"
              onClick={() => setView("profile")}
              className="min-w-0 text-left"
            >
              <p className="truncate text-[13px] font-semibold text-[#0F172A]">
                {user.name || "Administrator"}
              </p>
              <p className="truncate text-[11px] text-slate-500">{user.email}</p>
            </button>
            <button
              type="button"
              onClick={() => void handleSignOut()}
              className="shrink-0 text-xs font-semibold text-[#B42225]"
            >
              Sign out
            </button>
          </div>

          <div className="mt-auto hidden border-t border-[#047857]/10 px-4 py-5 lg:block">
            <div className="flex items-center gap-3 rounded-2xl bg-[#F8FAFC] p-3">
              <span className="grid size-9 shrink-0 place-items-center rounded-full bg-[#047857] text-[13px] font-bold text-[#FDE047]">
                {initial}
              </span>
              <div className="min-w-0">
                <p className="truncate text-[13.5px] font-semibold text-[#0F172A]">
                  {user.name || "Administrator"}
                </p>
                <p className="truncate text-xs text-slate-500">{user.email}</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => navigate("/")}
              className="mt-3 flex h-9 w-full items-center gap-2 rounded-xl px-3 text-[13px] font-medium text-slate-600 transition hover:bg-[#047857]/6 hover:text-[#0F172A]"
            >
              <Store className="size-4" />
              View storefront
            </button>
            <button
              type="button"
              onClick={() => void handleSignOut()}
              className="mt-1 flex h-9 w-full items-center gap-2 rounded-xl px-3 text-[13px] font-semibold text-[#B42225] transition hover:bg-[#B42225]/5"
            >
              <LogOut className="size-4" />
              Sign out
            </button>
          </div>
        </aside>

        <main className="min-w-0 flex-1 px-4 py-5 pb-10 sm:px-8 sm:py-6 lg:px-10 lg:py-8">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-1.5 text-sm text-slate-500">
              <span className="font-semibold text-[#0F172A]">Admin</span>
              <ChevronRight className="size-3.5" />
              <span className="capitalize">{view}</span>
            </div>
            <button
              type="button"
              onClick={() => navigate("/")}
              className="flex h-9 items-center gap-2 rounded-full border border-[#047857]/15 bg-white px-3.5 text-[13px] font-semibold text-[#047857] transition hover:bg-[#047857]/6"
            >
              <Store className="size-4" />
              Storefront
            </button>
          </div>

          <div className="mt-6">
            {view === "overview" ? (
              <Overview
                onViewOrders={() => setView("orders")}
                onViewProducts={() => setView("products")}
              />
            ) : view === "orders" ? (
              <AdminOrders />
            ) : view === "products" ? (
              <AdminProducts />
            ) : (
              <AdminProfile
                onViewProducts={() => setView("products")}
                onViewOrders={() => setView("orders")}
              />
            )}
          </div>
        </main>
      </div>
    </div>
  );
}
