import { FormEvent, useEffect, useState } from "react";
import { useNavigate } from "react-router";
import { Toaster, toast } from "sonner";
import {
  ArrowRight,
  Clock,
  CreditCard,
  LogOut,
  MapPin,
  Phone,
  ShieldCheck,
  User,
  UserRound,
  type LucideIcon,
} from "lucide-react";

import { useAdom } from "@/context/adom";
import { api, ApiError } from "@/lib/api";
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

type ProfileFieldKey =
  | "recipient"
  | "phone"
  | "address"
  | "city"
  | "region"
  | "countryCode";

type ProfileField = {
  key: ProfileFieldKey;
  label: string;
  hint: string;
  placeholder: string;
  type?: string;
  icon: LucideIcon;
  options?: { code: string; name: string }[];
};

const PROFILE_FIELDS: ProfileField[] = [
  {
    key: "recipient",
    label: "Recipient name",
    hint: "Used for deliveries",
    placeholder: "Who will receive deliveries",
    icon: User,
  },
  {
    key: "phone",
    label: "Phone number",
    hint: "For delivery updates",
    placeholder: "+234 803 000 0000",
    type: "tel",
    icon: Phone,
  },
  {
    key: "address",
    label: "Delivery address",
    hint: "House number, street and landmark",
    placeholder: "12 Market Road",
    icon: MapPin,
  },
  {
    key: "city",
    label: "City",
    hint: "Where deliveries arrive",
    placeholder: "Lagos",
    icon: MapPin,
  },
  {
    key: "region",
    label: "State / region",
    hint: "Optional: helps with accurate deliveries",
    placeholder: "Lagos State",
    icon: MapPin,
  },
  {
    key: "countryCode",
    label: "Country",
    hint: "Delivery country",
    placeholder: "Nigeria",
    icon: MapPin,
    options: COUNTRIES,
  },
];

const profileValue = (customer: CustomerProfile | null, key: ProfileFieldKey) => {
  if (!customer) return "";
  if (key === "recipient") return customer.recipient || customer.name || "";
  if (key === "countryCode") return countryName(customer.countryCode) ?? "";
  return customer[key] ?? "";
};

const editValue = (customer: CustomerProfile | null, key: ProfileFieldKey) => {
  if (!customer) return key === "countryCode" ? "NG" : "";
  if (key === "countryCode") return customer.countryCode ?? "NG";
  if (key === "recipient") return customer.recipient || customer.name || "";
  return customer[key] ?? "";
};

export default function AccountPage() {
  const { user, signOut } = useAdom();
  const navigate = useNavigate();
  const [customer, setCustomer] = useState<CustomerProfile | null>(null);
  const [editingField, setEditingField] = useState<ProfileFieldKey | null>(null);
  const [draft, setDraft] = useState("");
  const [fieldError, setFieldError] = useState<string | null>(null);
  const [savingField, setSavingField] = useState<ProfileFieldKey | null>(null);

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
        .catch(() => {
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
    navigate("/", { replace: true });
  };

  const beginEdit = (field: ProfileField) => {
    setEditingField(field.key);
    setFieldError(null);
    setDraft(editValue(customer, field.key));
  };

  const cancelEdit = () => {
    setEditingField(null);
    setFieldError(null);
  };

  const saveField = async (event: FormEvent, field: ProfileField) => {
    event.preventDefault();
    const value = draft.trim();
    setFieldError(null);

    if (field.key === "countryCode") {
      if (value.length !== 2) {
        setFieldError("Choose a valid country.");
        return;
      }
    } else if (field.key !== "region" && !value) {
      setFieldError(`${field.label} is required.`);
      return;
    }

    const body: Parameters<typeof api.updateProfile>[0] = {};
    if (field.key === "region") body.region = value || null;
    else if (field.key === "countryCode") body.countryCode = value.toUpperCase();
    else body[field.key] = value;

    setSavingField(field.key);
    try {
      const result = await api.updateProfile(body);
      if (result.customer) setCustomer(result.customer);
      setEditingField(null);
      setFieldError(null);
      toast.success(`${field.label} updated`);
    } catch (err) {
      if (err instanceof ApiError && err.fieldErrors?.[field.key]) {
        setFieldError(err.fieldErrors[field.key]);
      } else {
        setFieldError(err instanceof Error ? err.message : "Could not save this field.");
      }
    } finally {
      setSavingField(null);
    }
  };

  const userName = user?.name || "Adom member";
  const userEmail = user?.email ?? "";
  const accountLabel = customer?.role === "admin" ? "Administrator" : "Customer";
  const userAvatar = user?.avatarUrl;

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
        <section className="grid items-start gap-6 lg:grid-cols-2 lg:gap-8">
          <div className="min-w-0">
            <div className="rounded-3xl border border-[#047857]/10 bg-white p-6 sm:p-8 shadow-sm">
              <h2 className="mb-4 font-display text-lg font-medium tracking-[-0.02em] sm:text-xl">
                Profile
              </h2>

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
                <div className="min-w-0 flex-1">
                  <p className="truncate font-medium text-[#0F172A]">{userName}</p>
                  <p className="truncate text-sm text-slate-600">{userEmail}</p>
                  <p className="text-xs font-semibold uppercase tracking-[0.1em] text-[#047857]">
                    {accountLabel.toUpperCase()} account
                  </p>
                </div>
              </div>

              <div className="mt-5 divide-y divide-[#047857]/10 border-t border-[#047857]/10">
                {PROFILE_FIELDS.map((field) => {
                  const Icon = field.icon;
                  const editing = editingField === field.key;
                  const value = profileValue(customer, field.key);
                  const saving = savingField === field.key;

                  return (
                    <div key={field.key} className="py-3.5">
                      <div className="flex items-start justify-between gap-4">
                        <div className="min-w-0">
                          <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-slate-500">
                            {field.label}
                          </p>
                          <div className="mt-1 flex items-start gap-2 text-sm">
                            <Icon className="mt-0.5 size-4 shrink-0 text-[#047857]" />
                            <span
                              className={
                                value
                                  ? "break-words font-medium text-[#0F172A]"
                                  : "text-slate-400"
                              }
                            >
                              {value || "Not provided"}
                            </span>
                          </div>
                          <p className="mt-1 text-xs text-slate-500">{field.hint}</p>
                        </div>
                        {!editing && (
                          <button
                            type="button"
                            onClick={() => beginEdit(field)}
                            className="h-8 shrink-0 rounded-lg px-3 text-xs font-semibold text-[#047857] transition hover:bg-[#047857]/6"
                          >
                            Edit
                          </button>
                        )}
                      </div>

                      {editing && (
                        <form onSubmit={(event) => saveField(event, field)} className="mt-3">
                          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                            {field.options ? (
                              <select
                                autoFocus
                                value={draft}
                                onChange={(event) => setDraft(event.target.value)}
                                className="h-10 min-w-0 flex-1 rounded-xl border border-[#047857]/15 bg-white px-3 text-sm text-[#0F172A] outline-none transition focus:border-[#047857] focus:ring-2 focus:ring-[#047857]/10"
                              >
                                {field.options.map((option) => (
                                  <option key={option.code} value={option.code}>
                                    {option.name}
                                  </option>
                                ))}
                              </select>
                            ) : (
                              <input
                                autoFocus
                                type={field.type ?? "text"}
                                value={draft}
                                onChange={(event) => setDraft(event.target.value)}
                                placeholder={field.placeholder}
                                aria-invalid={Boolean(fieldError)}
                                className={`h-10 min-w-0 flex-1 rounded-xl border px-3 text-sm text-[#0F172A] outline-none transition focus:ring-2 ${
                                  fieldError
                                    ? "border-[#B42225] focus:border-[#B42225] focus:ring-[#B42225]/10"
                                    : "border-[#047857]/15 focus:border-[#047857] focus:ring-[#047857]/10"
                                }`}
                              />
                            )}
                            <div className="flex shrink-0 items-center gap-2">
                              <button
                                type="submit"
                                disabled={saving}
                                className="h-10 rounded-xl bg-[#047857] px-4 text-sm font-semibold text-[#F8FAFC] transition hover:bg-[#065F46] disabled:opacity-60 disabled:cursor-not-allowed"
                              >
                                {saving ? "Saving…" : "Save"}
                              </button>
                              <button
                                type="button"
                                onClick={cancelEdit}
                                disabled={saving}
                                className="h-10 rounded-xl px-3 text-sm font-semibold text-slate-600 transition hover:bg-slate-100 disabled:opacity-60 disabled:cursor-not-allowed"
                              >
                                Cancel
                              </button>
                            </div>
                          </div>
                          {fieldError ? (
                            <p className="mt-2 text-xs font-medium text-[#B42225]">
                              {fieldError}
                            </p>
                          ) : (
                            <p className="mt-2 text-xs text-slate-500">
                              Only this field is updated.
                            </p>
                          )}
                        </form>
                      )}
                    </div>
                  );
                })}

                <div className="flex items-start justify-between gap-4 py-3.5">
                  <div>
                    <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-slate-500">
                      Account type
                    </p>
                    <div className="mt-1 flex items-center gap-2 text-sm">
                      <CreditCard className="size-4 shrink-0 text-[#047857]" />
                      <span className="font-medium text-[#0F172A]">
                        {customer?.role === "admin" ? "Administrator" : "Customer"}
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              <div className="mt-5 flex flex-wrap items-center gap-3 border-t border-[#047857]/10 pt-5">
                {customer?.role === "admin" ? (
                  <button
                    type="button"
                    onClick={() => navigate("/admin")}
                    className="flex h-10 items-center gap-2 rounded-xl bg-[#047857] px-4 text-sm font-semibold text-[#F8FAFC] transition hover:bg-[#065F46]"
                  >
                    <ShieldCheck className="size-4" />
                    Admin console
                  </button>
                ) : null}
                <button
                  type="button"
                  onClick={handleSignOut}
                  className="flex h-10 items-center gap-2 rounded-xl border border-[#047857]/12 px-4 text-sm font-semibold text-[#B42225] transition hover:bg-[#B42225]/5"
                >
                  <LogOut className="size-4" />
                  Sign out
                </button>
              </div>
            </div>
          </div>

          <div className="min-w-0">
            <div className="rounded-3xl border border-[#047857]/10 bg-white p-6 sm:p-8 shadow-sm">
              <div className="mb-4 flex items-center justify-between">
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
                      <div className="flex min-w-0 items-center gap-3">
                        <div className="grid size-8 shrink-0 place-items-center rounded-lg bg-[#ECFDF5] text-[#047857]">
                          <Clock className="size-4" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="truncate font-medium text-sm text-[#0F172A]">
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
                      <div className="shrink-0 text-right">
                        <p className="font-medium text-sm text-[#0F172A]">
                          {formatNaira(Number(order.total) || 0)}
                        </p>
                        <span className={`text-xs font-semibold ${
                          order.stage === "cancelled" ? "text-[#B42225]" : "text-[#047857]"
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
