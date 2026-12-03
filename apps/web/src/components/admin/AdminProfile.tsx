import { useEffect, useState } from "react";
import { useNavigate } from "react-router";
import {
  ClipboardList,
  Loader2,
  Mail,
  Package,
  RefreshCw,
  ShieldCheck,
  Store,
  UserRound,
} from "lucide-react";
import { toast } from "sonner";

import { Panel } from "@/components/admin/ui";
import { useAdom } from "@/context/adom";
import { ApiError, api, type ApiCustomer } from "@/lib/api";
import { cn } from "@/lib/utils";

const inputClass =
  "h-11 w-full rounded-xl border border-[#047857]/15 bg-white px-3 text-sm text-[#0F172A] outline-none transition placeholder:text-slate-400 focus:border-[#047857] focus:ring-2 focus:ring-[#047857]/10";

type ProfileForm = {
  name: string;
  phone: string;
  address: string;
  city: string;
  region: string;
};

const emptyForm: ProfileForm = { name: "", phone: "", address: "", city: "", region: "" };

export function AdminProfile({
  onViewProducts,
  onViewOrders,
}: {
  onViewProducts: () => void;
  onViewOrders: () => void;
}) {
  const { user, signOut } = useAdom();
  const navigate = useNavigate();
  const [customer, setCustomer] = useState<ApiCustomer | null>(null);
  const [form, setForm] = useState<ProfileForm>(emptyForm);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    let alive = true;
    api
      .customers()
      .then((result) => {
        if (!alive) return;
        setCustomer(result.customer);
        setForm({
          name: result.customer.name ?? "",
          phone: result.customer.phone ?? "",
          address: result.customer.address ?? "",
          city: result.customer.city ?? "",
          region: result.customer.region ?? "",
        });
        setError(null);
      })
      .catch((cause) => {
        if (!alive) return;
        setError(cause instanceof Error ? cause.message : "Could not load your profile.");
      })
      .finally(() => {
        if (alive) setLoading(false);
      });
    return () => {
      alive = false;
    };
  }, []);

  const update = (key: keyof ProfileForm, value: string) =>
    setForm((current) => ({ ...current, [key]: value }));

  const save = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (saving) return;
    setSaving(true);
    setError(null);
    setFieldErrors({});

    const payload: Record<string, string> = {};
    if (form.name.trim()) payload.name = form.name.trim();
    if (form.phone.trim()) payload.phone = form.phone.trim();
    if (form.address.trim()) payload.address = form.address.trim();
    if (form.city.trim()) payload.city = form.city.trim();
    if (form.region.trim()) payload.region = form.region.trim();

    if (!Object.keys(payload).length) {
      setError("Add a name, phone number or delivery address before saving.");
      setSaving(false);
      return;
    }

    try {
      const result = await api.updateProfile(payload);
      if (result.customer) setCustomer(result.customer);
      toast.success("Profile saved", {
        description: "Your administrator details are up to date.",
      });
    } catch (cause) {
      if (cause instanceof ApiError) {
        setFieldErrors(cause.fieldErrors ?? {});
        setError(cause.message);
      } else {
        setError(cause instanceof Error ? cause.message : "Could not save your profile.");
      }
    } finally {
      setSaving(false);
    }
  };

  const handleSignOut = async () => {
    await signOut();
    navigate("/");
  };

  const displayName = customer?.name || user?.name || "Administrator";
  const initial = displayName.slice(0, 1).toUpperCase();
  const joined = user?.createdAt
    ? new Date(user.createdAt).toLocaleDateString(undefined, {
        month: "long",
        day: "numeric",
        year: "numeric",
      })
    : null;

  return (
    <section>
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-2xl tracking-[-0.02em] sm:text-[28px]">Profile</h1>
          <p className="mt-1 text-sm text-slate-600">
            Your administrator identity, contact details and console shortcuts.
          </p>
        </div>
        <button
          type="button"
          onClick={() => window.location.reload()}
          className="flex h-10 w-fit items-center gap-2 rounded-full border border-[#047857]/15 bg-white px-4 text-[14px] font-semibold text-[#047857] transition hover:bg-[#047857]/6"
        >
          <RefreshCw className="size-4" />
          Reload
        </button>
      </div>

      <div className="mt-6 grid gap-4 xl:grid-cols-[minmax(0,320px)_minmax(0,1fr)]">
        <Panel className="overflow-hidden p-0 sm:p-0">
          <div className="bg-[#047857] px-6 py-7 text-[#F8FAFC]">
            <div className="flex items-center gap-4">
              <span className="grid size-16 shrink-0 place-items-center rounded-full bg-[#FDE047] font-display text-2xl font-semibold text-[#0F172A]">
                {initial}
              </span>
              <div className="min-w-0">
                <p className="truncate font-display text-xl tracking-[-0.02em]">{displayName}</p>
                <p className="mt-0.5 flex items-center gap-1.5 text-[13px] text-[#F8FAFC]/75">
                  <ShieldCheck className="size-3.5 text-[#FDE047]" />
                  Administrator
                </p>
              </div>
            </div>
            <p className="mt-5 flex items-center gap-2 truncate text-[13px] text-[#F8FAFC]/80">
              <Mail className="size-3.5 shrink-0" />
              <span className="truncate">{user?.email || customer?.email || "No email on file"}</span>
            </p>
          </div>
          <dl className="divide-y divide-[#047857]/8 px-6 py-4 text-sm">
            <div className="flex items-center justify-between gap-3 py-2.5">
              <dt className="text-slate-600">Role</dt>
              <dd className="rounded-full bg-[#ECFDF5] px-2.5 py-1 text-[11px] font-semibold uppercase tracking-[0.08em] text-[#047857]">
                {customer?.role === "admin" || user?.role === "admin" ? "Admin" : "Customer"}
              </dd>
            </div>
            <div className="flex items-center justify-between gap-3 py-2.5">
              <dt className="text-slate-600">Sign-in method</dt>
              <dd className="capitalize text-[#0F172A]">{user?.provider || "email"}</dd>
            </div>
            <div className="flex items-center justify-between gap-3 py-2.5">
              <dt className="text-slate-600">Member since</dt>
              <dd className="text-[#0F172A]">{joined ?? "Unknown"}</dd>
            </div>
            <div className="flex items-center justify-between gap-3 py-2.5">
              <dt className="text-slate-600">Delivery city</dt>
              <dd className="truncate text-[#0F172A]">{customer?.city || "Not set"}</dd>
            </div>
          </dl>
        </Panel>

        <div className="space-y-4">
          <Panel>
            <div className="flex items-start gap-3">
              <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-[#ECFDF5] text-[#047857]">
                <UserRound className="size-5" />
              </span>
              <div>
                <h2 className="font-display text-lg tracking-[-0.02em]">Contact details</h2>
                <p className="mt-0.5 text-sm text-slate-600">
                  Used on orders and for account communication.
                </p>
              </div>
            </div>

            {loading ? (
              <div className="mt-5 h-48 animate-pulse rounded-2xl bg-[#F8FAFC]" />
            ) : (
              <form onSubmit={save} className="mt-5">
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="admin-name"
                      className="text-[12px] font-semibold uppercase tracking-[0.08em] text-slate-500"
                    >
                      Full name
                    </label>
                    <input
                      id="admin-name"
                      value={form.name}
                      onChange={(event) => update("name", event.target.value)}
                      placeholder="Your name"
                      className={cn(inputClass, "mt-1.5")}
                    />
                    {fieldErrors.recipient ? (
                      <p className="mt-1 text-xs font-medium text-[#B42225]">
                        {fieldErrors.recipient}
                      </p>
                    ) : null}
                  </div>
                  <div>
                    <label
                      htmlFor="admin-phone"
                      className="text-[12px] font-semibold uppercase tracking-[0.08em] text-slate-500"
                    >
                      Phone number
                    </label>
                    <input
                      id="admin-phone"
                      value={form.phone}
                      onChange={(event) => update("phone", event.target.value)}
                      placeholder="0803 000 0000"
                      inputMode="tel"
                      className={cn(inputClass, "mt-1.5")}
                    />
                    {fieldErrors.phone ? (
                      <p className="mt-1 text-xs font-medium text-[#B42225]">{fieldErrors.phone}</p>
                    ) : null}
                  </div>
                  <div className="sm:col-span-2">
                    <label
                      htmlFor="admin-address"
                      className="text-[12px] font-semibold uppercase tracking-[0.08em] text-slate-500"
                    >
                      Delivery address
                    </label>
                    <input
                      id="admin-address"
                      value={form.address}
                      onChange={(event) => update("address", event.target.value)}
                      placeholder="Street, area, landmark"
                      className={cn(inputClass, "mt-1.5")}
                    />
                    {fieldErrors.address ? (
                      <p className="mt-1 text-xs font-medium text-[#B42225]">{fieldErrors.address}</p>
                    ) : null}
                  </div>
                  <div>
                    <label
                      htmlFor="admin-city"
                      className="text-[12px] font-semibold uppercase tracking-[0.08em] text-slate-500"
                    >
                      City
                    </label>
                    <input
                      id="admin-city"
                      value={form.city}
                      onChange={(event) => update("city", event.target.value)}
                      placeholder="Lagos"
                      className={cn(inputClass, "mt-1.5")}
                    />
                    {fieldErrors.city ? (
                      <p className="mt-1 text-xs font-medium text-[#B42225]">{fieldErrors.city}</p>
                    ) : null}
                  </div>
                  <div>
                    <label
                      htmlFor="admin-region"
                      className="text-[12px] font-semibold uppercase tracking-[0.08em] text-slate-500"
                    >
                      State / region
                    </label>
                    <input
                      id="admin-region"
                      value={form.region}
                      onChange={(event) => update("region", event.target.value)}
                      placeholder="Lagos"
                      className={cn(inputClass, "mt-1.5")}
                    />
                  </div>
                </div>

                {error ? (
                  <p role="alert" className="mt-4 text-sm font-medium text-[#B42225]">
                    {error}
                  </p>
                ) : null}

                <div className="mt-5 flex flex-col gap-2 sm:flex-row sm:justify-end">
                  <button
                    type="submit"
                    disabled={saving}
                    className="flex h-11 items-center justify-center gap-2 rounded-full bg-[#047857] px-5 text-sm font-semibold text-white transition hover:bg-[#065F46] disabled:opacity-60"
                  >
                    {saving ? <Loader2 className="size-4 animate-spin" /> : null}
                    Save changes
                  </button>
                </div>
              </form>
            )}
          </Panel>

          <div className="grid gap-4 sm:grid-cols-2">
            <Panel>
              <h2 className="font-display text-lg tracking-[-0.02em]">Console shortcuts</h2>
              <div className="mt-3 space-y-2">
                <button
                  type="button"
                  onClick={onViewProducts}
                  className="flex w-full items-center gap-2.5 rounded-xl border border-[#047857]/12 px-3.5 py-3 text-left text-sm font-medium text-[#0F172A] transition hover:bg-[#047857]/6"
                >
                  <Package className="size-4 text-[#047857]" />
                  Manage the catalogue
                </button>
                <button
                  type="button"
                  onClick={onViewOrders}
                  className="flex w-full items-center gap-2.5 rounded-xl border border-[#047857]/12 px-3.5 py-3 text-left text-sm font-medium text-[#0F172A] transition hover:bg-[#047857]/6"
                >
                  <ClipboardList className="size-4 text-[#047857]" />
                  Review orders
                </button>
                <button
                  type="button"
                  onClick={() => navigate("/")}
                  className="flex w-full items-center gap-2.5 rounded-xl border border-[#047857]/12 px-3.5 py-3 text-left text-sm font-medium text-[#0F172A] transition hover:bg-[#047857]/6"
                >
                  <Store className="size-4 text-[#047857]" />
                  View the storefront
                </button>
              </div>
            </Panel>

            <Panel>
              <h2 className="font-display text-lg tracking-[-0.02em]">Session</h2>
              <p className="mt-1 text-sm leading-relaxed text-slate-600">
                You are signed in with an administrator session. Signing out clears it on this
                device.
              </p>
              <div className="mt-4 rounded-2xl bg-[#ECFDF5] px-3.5 py-3 text-[13px] leading-relaxed text-[#065F46]">
                <span className="flex items-center gap-1.5 font-semibold">
                  <ShieldCheck className="size-3.5" />
                  Admin access is granted from the database
                </span>
                <span className="mt-1 block text-[#047857]">
                  Roles are managed in adom_roles, so this console cannot be opened by customers.
                </span>
              </div>
              <button
                type="button"
                onClick={() => void handleSignOut()}
                className="mt-4 flex h-10 w-full items-center justify-center rounded-full border border-[#B42225]/20 text-sm font-semibold text-[#B42225] transition hover:bg-[#B42225]/6"
              >
                Sign out
              </button>
            </Panel>
          </div>
        </div>
      </div>
    </section>
  );
}
