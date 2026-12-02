import { FormEvent, useEffect, useState } from "react";
import { useNavigate } from "react-router";
import { Toaster, toast } from "sonner";
import {
  ArrowRight,
  Clock,
  CreditCard,
  LogOut,
  Mail,
  MapPin,
  Phone,
  ShieldCheck,
  User,
  UserRound,
} from "lucide-react";

import { useAdom } from "@/context/adom";
import { api } from "@/lib/api";
import { formatNaira } from "@/lib/catalog";

const COUNTRIES: { code: string; name: string }[] = [
  { code: "NG", name: "Nigeria" },
  { code: "GH", name: "Ghana" },
  { code: "KE", name: "Kenya" },
  { code: "ZA", name: "South Africa" },
  { code: "EG", name: "Egypt" },
  { code: "ET", name: "Ethiopia" },
  { code: "TZ", name: "Tanzania" },
  { code: "UG", name: "Uganda" },
  { code: "GB", name: "United Kingdom" },
  { code: "US", name: "United States" },
  { code: "CA", name: "Canada" },
  { code: "AU", name: "Australia" },
  { code: "FR", name: "France" },
  { code: "DE", name: "Germany" },
  { code: "IN", name: "India" },
  { code: "CN", name: "China" },
  { code: "JP", name: "Japan" },
  { code: "BR", name: "Brazil" },
  { code: "MX", name: "Mexico" },
  { code: "AE", name: "United Arab Emirates" },
  { code: "SA", name: "Saudi Arabia" },
];

const countryName = (code: string | null | undefined) =>
  COUNTRIES.find((c) => c.code === code)?.name ?? code ?? null;

type CustomerProfile = {
  id: string;
  name: string | null;
  email: string;
  phone: string | null;
  recipient: string | null;
  address: string | null;
  city: string | null;
  region: string | null;
  countryCode: string | null;
  role: string;
};

type ProfileForm = {
  recipient: string;
  phone: string;
  address: string;
  city: string;
  region: string;
  countryCode: string;
};

const emptyForm: ProfileForm = {
  recipient: "",
  phone: "",
  address: "",
  city: "",
  region: "",
  countryCode: "NG",
};

export default function AccountPage() {
  const { user, signOut } = useAdom();
  const navigate = useNavigate();
  const [customer, setCustomer] = useState<CustomerProfile | null>(null);
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState<ProfileForm>(emptyForm);
  const [saving, setSaving] = useState(false);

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
    Promise.allSettled([
      api
        .customers()
        .then((result) => {
          if (alive) {
            setCustomer(result.customer);
          }
        })
        .catch((err) => {
          if (alive) setError(`Failed to load profile: ${err.message || 'Unknown error'}`);
        }),
      api
        .orders()
        .then((result) => {
          if (alive) setOrders(result.orders);
        })
        .catch((err) => {
          // Silent fail for orders
        }),
    ])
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

  const startEditing = () => {
    setForm({
      recipient: customer?.recipient ?? customer?.name ?? user?.name ?? "",
      phone: customer?.phone ?? "",
      address: customer?.address ?? "",
      city: customer?.city ?? "",
      region: customer?.region ?? "",
      countryCode: customer?.countryCode ?? "NG",
    });
    setEditing(true);
  };

  const updateField = (field: keyof ProfileForm, value: string) =>
    setForm((prev) => ({ ...prev, [field]: value }));

  const handleSaveProfile = async (event: FormEvent) => {
    event.preventDefault();
    setSaving(true);
    try {
      await api.updateProfile({
        recipient: form.recipient,
        phone: form.phone,
        address: form.address,
        city: form.city,
        region: form.region.trim() || null,
        countryCode: form.countryCode,
      });
      const refreshed = await api.customers();
      setCustomer(refreshed.customer);
      setEditing(false);
      toast.success("Profile updated");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not save your profile.");
    } finally {
      setSaving(false);
    }
  };

  const userName = user?.name || "Adom member";
  const userEmail = user?.email ?? "";
  const userProvider = user?.provider ?? "customer";
  const userAvatar = user?.avatarUrl;

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F8FAFC]">
        <div className="flex flex-col items-center gap-3">
          <div className="grid size-12 place-items-center rounded-full bg-[#047857] text-[#FDE047]">
            <User className="size-6" />
          </div>
          <p className="font-medium text-slate-600">Loading your accountâ€¦</p>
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
              onClick={() => navigate("/")}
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
                    {userAvatar ? (
                      <img
                        src={userAvatar}
                        alt=""
                        className="size-10 rounded-2xl object-cover"
                      />
                    ) : (
                      <span className="text-sm font-bold text-[#0F172A]">
                        {userName.slice(0, 1).toUpperCase()}
                      </span>
                    )}
                  </div>
                  <div className="flex-1">
                    <p className="font-medium text-[#0F172A]">{userName}</p>
                    <p className="text-sm text-slate-600">{userEmail}</p>
                    <p className="text-xs font-semibold uppercase tracking-[0.1em] text-[#047857]">
                      {userProvider.replace("_", " ").toUpperCase()} account
                    </p>
                  </div>
                </div>

                {!customer && !editing && (
                  <div className="pt-4 border-t border-[#047857]/10 text-center py-8">
                    <p className="text-sm text-slate-600 mb-4">
                      No profile information yet. Click below to add your delivery details.
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        setCustomer({
                          id: user?.id || '',
                          name: user?.name || null,
                          email: user?.email || '',
                          phone: null,
                          recipient: null,
                          address: null,
                          city: null,
                          region: null,
                          countryCode: null,
                          role: 'customer',
                        });
                        setEditing(true);
                      }}
                      className="flex h-10 items-center gap-2 rounded-xl border border-[#047857]/12 px-4 text-[14px] font-semibold text-[#047857] transition hover:bg-[#047857]/6 mx-auto"
                    >
                      Add profile details
                    </button>
                  </div>
                )}

                {customer && !editing && (
                  <div className="pt-4 border-t border-[#047857]/10 space-y-4">
                    <div className="grid gap-4 sm:grid-cols-2">
                      <div className="space-y-1">
                        <label className="text-xs font-semibold uppercase tracking-[0.1em] text-slate-500">
                          Recipient Name
                        </label>
                        <div className="flex items-center gap-3 text-sm text-[#0F172A]">
                          <User className="size-4 shrink-0 text-[#047857]" />
                          <span className="font-medium">{customer.recipient || customer.name || "Not provided"}</span>
                        </div>
                      </div>
                      <div className="space-y-1">
                        <label className="text-xs font-semibold uppercase tracking-[0.1em] text-slate-500">
                          Phone Number
                        </label>
                        <div className="flex items-center gap-3 text-sm text-[#0F172A]">
                          <Phone className="size-4 shrink-0 text-[#047857]" />
                          <span className="font-medium">{customer.phone || "Not provided"}</span>
                        </div>
                      </div>
                    </div>
                    
                    <div className="space-y-1">
                      <label className="text-xs font-semibold uppercase tracking-[0.1em] text-slate-500">
                        Email Address
                      </label>
                      <div className="flex items-center gap-3 text-sm text-[#0F172A]">
                        <Mail className="size-4 shrink-0 text-[#047857]" />
                        <span className="font-medium">{customer.email}</span>
                      </div>
                    </div>
                    
                    <div className="space-y-1">
                      <label className="text-xs font-semibold uppercase tracking-[0.1em] text-slate-500">
                        Delivery Address
                      </label>
                      <div className="flex items-start gap-3 text-sm text-[#0F172A]">
                        <MapPin className="size-4 shrink-0 text-[#047857] mt-0.5" />
                        <div className="flex-1">
                          <p className="font-medium">{customer.address || "Not provided"}</p>
                          <p className="text-slate-600 mt-1">
                            {[customer.city, customer.region, countryName(customer.countryCode)]
                              .filter(Boolean)
                              .join(", ") || "City and country not set"}
                          </p>
                        </div>
                      </div>
                    </div>
                    
                    <div className="space-y-1">
                      <label className="text-xs font-semibold uppercase tracking-[0.1em] text-slate-500">
                        Account Type
                      </label>
                      <div className="flex items-center gap-3 text-sm text-[#0F172A]">
                        <CreditCard className="size-4 shrink-0 text-[#047857]" />
                        <span className="font-medium">
                          {customer.role === "admin" ? "Administrator" : "Customer"}
                        </span>
                      </div>
                    </div>
                  </div>
                )}

                {customer && editing && (
                  <form
                    onSubmit={handleSaveProfile}
                    className="pt-4 border-t border-[#047857]/10 grid gap-4 sm:grid-cols-2"
                  >
                    <div className="sm:col-span-2">
                      <label className="flex flex-col gap-1.5">
                        <span className="text-sm font-medium text-[#0F172A]">
                          Recipient name <span className="text-[#B42225]">*</span>
                        </span>
                        <input
                          required
                          value={form.recipient}
                          onChange={(e) => updateField("recipient", e.target.value)}
                          placeholder="Who will receive deliveries"
                          className="h-11 rounded-xl border border-[#047857]/15 px-4 text-[#0F172A] outline-none transition focus:border-[#047857] focus:ring-2 focus:ring-[#047857]/10"
                        />
                        <span className="text-xs text-slate-500">
                          This name will be used for deliveries
                        </span>
                      </label>
                    </div>
                    
                    <label className="flex flex-col gap-1.5">
                      <span className="text-sm font-medium text-[#0F172A]">
                        Phone number <span className="text-[#B42225]">*</span>
                      </span>
                      <input
                        required
                        type="tel"
                        value={form.phone}
                        onChange={(e) => updateField("phone", e.target.value)}
                        placeholder="+234 XXX XXX XXXX"
                        className="h-11 rounded-xl border border-[#047857]/15 px-4 text-[#0F172A] outline-none transition focus:border-[#047857] focus:ring-2 focus:ring-[#047857]/10"
                      />
                      <span className="text-xs text-slate-500">
                        For delivery updates and contact
                      </span>
                    </label>
                    
                    <label className="flex flex-col gap-1.5">
                      <span className="text-sm font-medium text-[#0F172A]">
                        Country <span className="text-[#B42225]">*</span>
                      </span>
                      <select
                        required
                        value={form.countryCode}
                        onChange={(e) => updateField("countryCode", e.target.value)}
                        className="h-11 rounded-xl border border-[#047857]/15 bg-white px-4 text-[#0F172A] outline-none transition focus:border-[#047857] focus:ring-2 focus:ring-[#047857]/10"
                      >
                        {COUNTRIES.map((c) => (
                          <option key={c.code} value={c.code}>
                            {c.name}
                          </option>
                        ))}
                      </select>
                      <span className="text-xs text-slate-500">
                        Where you want deliveries sent
                      </span>
                    </label>
                    
                    <div className="sm:col-span-2">
                      <label className="flex flex-col gap-1.5">
                        <span className="text-sm font-medium text-[#0F172A]">
                          Street address <span className="text-[#B42225]">*</span>
                        </span>
                        <input
                          required
                          value={form.address}
                          onChange={(e) => updateField("address", e.target.value)}
                          placeholder="House number and street name"
                          className="h-11 rounded-xl border border-[#047857]/15 px-4 text-[#0F172A] outline-none transition focus:border-[#047857] focus:ring-2 focus:ring-[#047857]/10"
                        />
                        <span className="text-xs text-slate-500">
                          Include house/flat number, street name, and landmark
                        </span>
                      </label>
                    </div>
                    
                    <label className="flex flex-col gap-1.5">
                      <span className="text-sm font-medium text-[#0F172A]">
                        City <span className="text-[#B42225]">*</span>
                      </span>
                      <input
                        required
                        value={form.city}
                        onChange={(e) => updateField("city", e.target.value)}
                        placeholder="e.g., Lagos, Accra, Nairobi"
                        className="h-11 rounded-xl border border-[#047857]/15 px-4 text-[#0F172A] outline-none transition focus:border-[#047857] focus:ring-2 focus:ring-[#047857]/10"
                      />
                    </label>
                    
                    <label className="flex flex-col gap-1.5">
                      <span className="text-sm font-medium text-[#0F172A]">
                        State / Region / County
                      </span>
                      <input
                        value={form.region}
                        onChange={(e) => updateField("region", e.target.value)}
                        placeholder="e.g., Lagos State, Greater Accra"
                        className="h-11 rounded-xl border border-[#047857]/15 px-4 text-[#0F172A] outline-none transition focus:border-[#047857] focus:ring-2 focus:ring-[#047857]/10"
                      />
                      <span className="text-xs text-slate-500">
                        Optional - helps with more accurate deliveries
                      </span>
                    </label>
                    
                    <div className="sm:col-span-2 flex items-center gap-3 pt-2">
                      <button
                        type="submit"
                        disabled={saving}
                        className="flex h-11 items-center gap-2 rounded-full bg-[#047857] px-6 text-[15px] font-semibold text-[#F8FAFC] transition hover:bg-[#065F46] disabled:opacity-60 disabled:cursor-not-allowed"
                      >
                        {saving ? (
                          <>
                            <svg className="size-4 animate-spin" fill="none" viewBox="0 0 24 24">
                              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                            </svg>
                            Saving…
                          </>
                        ) : (
                          <>
                            <ShieldCheck className="size-4" />
                            Save changes
                          </>
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditing(false)}
                        disabled={saving}
                        className="h-11 rounded-full px-5 text-[15px] font-semibold text-slate-600 hover:bg-slate-100 disabled:opacity-60 disabled:cursor-not-allowed"
                      >
                        Cancel
                      </button>
                    </div>
                  </form>
                )}
              </div>

              {customer && !editing && (
                <div className="mt-6">
                  <button
                    type="button"
                    onClick={startEditing}
                    className="flex h-10 items-center gap-2 rounded-xl border border-[#047857]/12 px-4 text-[14px] font-semibold text-[#047857] transition hover:bg-[#047857]/6"
                  >
                    Edit profile
                  </button>
                </div>
              )}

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
                    <UserRound className="size-6" />
                  </div>
                  <h3 className="mt-4 font-medium text-[#0F172A]">
                    No orders yet
                  </h3>
                  <p className="mt-1 text-sm text-slate-600">
                    Your first order will appear here once placed
                  </p>
                  <button
                    type="button"
                    onClick={() => navigate("/")}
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
                            Order #{order.reference ?? order.id}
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
                          {formatNaira(Number(order.total) || 0)}
                        </p>
                        <span className={`text-xs font-semibold ${
                          order.stage === "delivered"
                            ? "text-[#047857]"
                            : order.stage === "cancelled"
                              ? "text-[#B42225]"
                              : "text-[#047857]"
                        }`}>
                          {(order.stage ?? "").replace("_", " ").toUpperCase()}
                        </span>
                      </div>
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
