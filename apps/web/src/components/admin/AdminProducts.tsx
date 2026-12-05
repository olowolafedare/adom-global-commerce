import { useCallback, useEffect, useState, type ReactNode } from "react";
import { Loader2, Package, Pencil, Plus, RefreshCw, Search, Trash2, X } from "lucide-react";
import { toast } from "sonner";

import { EmptyState, Panel, StatusPill, TableSkeleton } from "@/components/admin/ui";
import { ApiError, api, type ApiAdminCategory, type ApiAdminProduct } from "@/lib/api";
import { CATEGORY_LIST, formatNaira } from "@/lib/catalog";
import { cn } from "@/lib/utils";

const STATUS_FILTERS = ["all", "active", "draft"] as const;

const ICON_CHOICES = [
  { value: "bag", label: "Shopping bag" },
  { value: "smartphone", label: "Smartphone" },
  { value: "sneakers", label: "Sneakers" },
  { value: "cooker", label: "Cookware" },
  { value: "grocery", label: "Groceries" },
  { value: "headphones", label: "Headphones" },
];

const BADGE_SUGGESTIONS = ["New", "Verified", "Best seller", "Limited"];

type FormState = {
  id: string | null;
  name: string;
  category: string;
  seller: string;
  location: string;
  price: string;
  oldPrice: string;
  stock: string;
  badge: string;
  icon: string;
  status: string;
  express: boolean;
  image: string;
  blurb: string;
  specs: string;
};

const emptyForm = (): FormState => ({
  id: null,
  name: "",
  category: CATEGORY_LIST.find((entry) => entry.id !== "all")?.id ?? "electronics",
  seller: "Adom Supply",
  location: "Lagos",
  price: "",
  oldPrice: "",
  stock: "10",
  badge: "New",
  icon: "bag",
  status: "active",
  express: false,
  image: "",
  blurb: "",
  specs: "",
});

const formFromProduct = (product: ApiAdminProduct): FormState => ({
  id: product.id,
  name: product.name,
  category: product.category,
  seller: product.seller,
  location: product.location ?? "",
  price: String(product.price),
  oldPrice: product.oldPrice === null ? "" : String(product.oldPrice),
  stock: String(product.stock),
  badge: product.badge ?? "",
  icon: ICON_CHOICES.some((choice) => choice.value === product.icon) ? product.icon : "bag",
  status: product.status,
  express: product.express,
  image: product.image ?? "",
  blurb: product.blurb ?? "",
  specs: (product.specs ?? []).join(", "),
});

const inputClass =
  "h-11 w-full rounded-xl border border-[#047857]/15 bg-white px-3 text-sm text-[#0F172A] outline-none transition placeholder:text-slate-400 focus:border-[#047857] focus:ring-2 focus:ring-[#047857]/10 disabled:opacity-60";

function Field({
  label,
  htmlFor,
  error,
  hint,
  children,
  className,
}: {
  label: string;
  htmlFor?: string;
  error?: string;
  hint?: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={className}>
      <label
        htmlFor={htmlFor}
        className="text-[12px] font-semibold uppercase tracking-[0.08em] text-slate-500"
      >
        {label}
      </label>
      <div className="mt-1.5">{children}</div>
      {error ? (
        <p className="mt-1 text-xs font-medium text-[#B42225]">{error}</p>
      ) : hint ? (
        <p className="mt-1 text-xs text-slate-500">{hint}</p>
      ) : null}
    </div>
  );
}

export function AdminProducts() {
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [query, setQuery] = useState("");
  const [products, setProducts] = useState<ApiAdminProduct[]>([]);
  const [categories, setCategories] = useState<ApiAdminCategory[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [savingId, setSavingId] = useState<string | null>(null);

  const [editor, setEditor] = useState<{ form: FormState } | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [confirmingDelete, setConfirmingDelete] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const result = await api.adminProducts({ status: statusFilter, q: query.trim() });
      setProducts(result.products);
      setError(null);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not load the catalogue.");
    } finally {
      setLoading(false);
    }
  }, [statusFilter, query]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void load();
    }, query ? 250 : 0);
    return () => window.clearTimeout(timer);
  }, [load, query]);

  useEffect(() => {
    let alive = true;
    api
      .adminCategories()
      .then((result) => {
        if (alive && result.categories.length) setCategories(result.categories);
      })
      .catch(() => {
        /* The bundled categories still populate the form */
      });
    return () => {
      alive = false;
    };
  }, []);

  const categoryOptions = categories.length
    ? categories
    : CATEGORY_LIST.filter((entry) => entry.id !== "all").map((entry) => ({
        id: entry.id,
        label: entry.label,
        icon: "bag",
      }));

  const openCreate = () => {
    setEditor({ form: emptyForm() });
    setFormError(null);
    setFieldErrors({});
    setConfirmingDelete(false);
  };

  const openEdit = (product: ApiAdminProduct) => {
    setEditor({ form: formFromProduct(product) });
    setFormError(null);
    setFieldErrors({});
    setConfirmingDelete(false);
  };

  const closeEditor = () => {
    if (saving) return;
    setEditor(null);
    setConfirmingDelete(false);
  };

  const updateForm = <K extends keyof FormState>(key: K, value: FormState[K]) => {
    setEditor((current) =>
      current ? { form: { ...current.form, [key]: value } as FormState } : current,
    );
  };

  const togglePublished = async (product: ApiAdminProduct) => {
    if (savingId) return;
    const next = product.status === "active" ? "draft" : "active";
    setSavingId(product.id);
    try {
      await api.adminSetProductStatus(product.id, next);
      setProducts((current) =>
        current.flatMap((item) => {
          if (item.id !== product.id) return [item];
          if (statusFilter !== "all" && next !== statusFilter) return [];
          return [{ ...item, status: next }];
        }),
      );
      toast.success(next === "active" ? "Published to the storefront" : "Moved to draft", {
        description: product.name,
      });
    } catch (cause) {
      toast.error("Could not update this product", {
        description: cause instanceof Error ? cause.message : "Please try again.",
      });
    } finally {
      setSavingId(null);
    }
  };

  const uploadProductImage = async (file: File) => {
    if (!editor || uploadingImage) return;
    setUploadingImage(true);
    setFormError(null);
    try {
      const uploaded = await api.adminUploadProductImage(file);
      updateForm("image", uploaded.publicUrl);
      toast.success("Product image uploaded", { description: "Saved to Cloudflare R2" });
    } catch (cause) {
      setFormError(cause instanceof Error ? cause.message : "Could not upload the product image.");
    } finally {
      setUploadingImage(false);
    }
  };

  const saveProduct = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!editor || saving) return;

    const form = editor.form;
    setSaving(true);
    setFormError(null);
    setFieldErrors({});

    const payload = {
      name: form.name.trim(),
      category: form.category,
      seller: form.seller.trim() || "Adom Supply",
      location: form.location.trim() || "Lagos",
      badge: form.badge.trim() || "New",
      icon: form.icon,
      status: form.status,
      express: form.express,
      image: form.image.trim() || null,
      blurb: form.blurb.trim(),
      specs: form.specs
        .split(/[\n,]+/)
        .map((entry) => entry.trim())
        .filter(Boolean)
        .slice(0, 12),
      price: Number(form.price),
      oldPrice: form.oldPrice.trim() === "" ? null : Number(form.oldPrice),
      stock: Number(form.stock || 0),
    };

    try {
      if (form.id) {
        await api.adminUpdateProduct(form.id, payload);
        toast.success("Product updated", { description: payload.name });
      } else {
        await api.adminCreateProduct(payload);
        toast.success(
          payload.status === "active" ? "Product published" : "Product saved as a draft",
          { description: `${payload.name} is now in the catalogue.` },
        );
      }
      setEditor(null);
      await load();
    } catch (cause) {
      if (cause instanceof ApiError) {
        setFieldErrors(cause.fieldErrors ?? {});
        setFormError(cause.message);
      } else {
        setFormError(cause instanceof Error ? cause.message : "Could not save this product.");
      }
    } finally {
      setSaving(false);
    }
  };

  const deleteProduct = async () => {
    if (!editor?.form.id || saving) return;
    setSaving(true);
    setFormError(null);
    try {
      await api.adminDeleteProduct(editor.form.id);
      toast.success("Product deleted", { description: editor.form.name });
      setEditor(null);
      setConfirmingDelete(false);
      await load();
    } catch (cause) {
      setFormError(cause instanceof Error ? cause.message : "Could not delete this product.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <section>
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-2xl tracking-[-0.02em] sm:text-[28px]">Catalogue</h1>
          <p className="mt-1 text-sm text-slate-600">
            Add products, set price and stock, and publish them to the storefront.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => void load()}
            disabled={loading}
            className="flex h-10 items-center gap-2 rounded-full border border-[#047857]/15 bg-white px-4 text-[14px] font-semibold text-[#047857] transition hover:bg-[#047857]/6 disabled:cursor-not-allowed disabled:opacity-60"
          >
            <RefreshCw className={cn("size-4", loading && "animate-spin")} />
            <span className="hidden sm:inline">Refresh</span>
          </button>
          <button
            type="button"
            onClick={openCreate}
            className="flex h-10 flex-1 items-center justify-center gap-2 rounded-full bg-[#047857] px-4 text-[14px] font-semibold text-white transition hover:bg-[#065F46] sm:flex-none"
          >
            <Plus className="size-4" />
            New product
          </button>
        </div>
      </div>

      <Panel className="mt-5 p-4 sm:p-4">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search by product, seller or category"
            aria-label="Search the catalogue"
            className="h-11 w-full rounded-xl border border-[#047857]/15 bg-[#F8FAFC]/60 pl-9 pr-9 text-sm text-[#0F172A] outline-none transition placeholder:text-slate-400 focus:border-[#047857] focus:bg-white focus:ring-2 focus:ring-[#047857]/10"
          />
          {query ? (
            <button
              type="button"
              onClick={() => setQuery("")}
              aria-label="Clear search"
              className="absolute right-2 top-1/2 grid size-7 -translate-y-1/2 place-items-center rounded-full text-slate-400 transition hover:bg-slate-100 hover:text-slate-600"
            >
              <X className="size-3.5" />
            </button>
          ) : null}
        </div>

        <div className="mt-3 flex flex-wrap gap-1.5">
          {STATUS_FILTERS.map((option) => (
            <button
              key={option}
              type="button"
              onClick={() => setStatusFilter(option)}
              className={cn(
                "h-8 rounded-full px-3 text-xs font-semibold capitalize transition",
                statusFilter === option
                  ? "bg-[#047857] text-[#F8FAFC] shadow-sm"
                  : "bg-[#F8FAFC] text-slate-600 hover:bg-[#047857]/8 hover:text-[#0F172A]",
              )}
            >
              {option === "all" ? "All products" : option}
            </button>
          ))}
        </div>
      </Panel>

      {loading ? (
        <TableSkeleton rows={5} />
      ) : error ? (
        <Panel className="mt-4 text-center">
          <p className="text-sm font-medium text-[#B42225]">{error}</p>
          <button
            type="button"
            onClick={() => void load()}
            className="mt-4 h-10 rounded-full bg-[#047857] px-4 text-sm font-semibold text-white transition hover:bg-[#065F46]"
          >
            Try again
          </button>
        </Panel>
      ) : products.length === 0 ? (
        <Panel className="mt-4">
          <EmptyState
            icon={Package}
            title="Nothing in this shelf"
            body="No products match this search or status. Add a product, or clear the filters."
            action={
              <button
                type="button"
                onClick={openCreate}
                className="flex h-10 items-center gap-2 rounded-full bg-[#047857] px-4 text-sm font-semibold text-white transition hover:bg-[#065F46]"
              >
                <Plus className="size-4" />
                New product
              </button>
            }
          />
        </Panel>
      ) : (
        <>
          <div className="mt-4 hidden overflow-hidden rounded-3xl border border-[#047857]/10 bg-white shadow-sm lg:block">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[880px] text-left text-sm">
                <thead className="bg-[#F8FAFC] text-[11px] uppercase tracking-[0.12em] text-slate-500">
                  <tr>
                    <th className="px-5 py-3 font-semibold">Product</th>
                    <th className="px-5 py-3 font-semibold">Category</th>
                    <th className="px-5 py-3 font-semibold">Price</th>
                    <th className="px-5 py-3 font-semibold">Stock</th>
                    <th className="px-5 py-3 font-semibold">Status</th>
                    <th className="px-5 py-3 text-right font-semibold">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#047857]/8">
                  {products.map((product) => (
                    <tr key={product.id} className="align-middle transition hover:bg-[#F8FAFC]/70">
                      <td className="px-5 py-4">
                        <div className="flex items-center gap-3">
                          {product.image ? (
                            <img
                              src={product.image}
                              alt=""
                              loading="lazy"
                              className="size-11 shrink-0 rounded-xl border border-[#047857]/10 object-cover"
                            />
                          ) : (
                            <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-[#ECFDF5] text-[#047857]">
                              <Package className="size-5" />
                            </span>
                          )}
                          <div className="min-w-0">
                            <p className="max-w-[260px] truncate font-medium text-[#0F172A]">
                              {product.name}
                            </p>
                            <p className="max-w-[260px] truncate text-xs text-slate-500">
                              {product.seller}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="px-5 py-4 capitalize text-slate-600">
                        {product.category.replace(/-/g, " ")}
                      </td>
                      <td className="px-5 py-4">
                        <p className="font-semibold text-[#0F172A]">{formatNaira(product.price)}</p>
                        {product.oldPrice ? (
                          <p className="text-xs text-slate-400 line-through">
                            {formatNaira(product.oldPrice)}
                          </p>
                        ) : null}
                      </td>
                      <td className="px-5 py-4 text-slate-600">{product.stock}</td>
                      <td className="px-5 py-4">
                        <StatusPill status={product.status} />
                      </td>
                      <td className="px-5 py-4">
                        <div className="flex items-center justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => openEdit(product)}
                            className="flex h-9 items-center gap-1.5 rounded-full border border-[#047857]/15 px-3 text-xs font-semibold text-[#0F172A] transition hover:bg-[#047857]/6"
                          >
                            <Pencil className="size-3.5" />
                            Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => void togglePublished(product)}
                            disabled={savingId === product.id}
                            className={cn(
                              "h-9 rounded-full px-3.5 text-xs font-semibold transition disabled:cursor-wait disabled:opacity-60",
                              product.status === "active"
                                ? "border border-[#047857]/15 text-[#047857] hover:bg-[#047857]/6"
                                : "bg-[#047857] text-[#F8FAFC] hover:bg-[#065F46]",
                            )}
                          >
                            {savingId === product.id
                              ? "Saving…"
                              : product.status === "active"
                                ? "Unpublish"
                                : "Publish"}
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="mt-4 space-y-3 lg:hidden">
            {products.map((product) => (
              <div
                key={product.id}
                className="rounded-3xl border border-[#047857]/10 bg-white p-4 shadow-sm"
              >
                <div className="flex items-start gap-3">
                  {product.image ? (
                    <img
                      src={product.image}
                      alt=""
                      loading="lazy"
                      className="size-14 shrink-0 rounded-xl border border-[#047857]/10 object-cover"
                    />
                  ) : (
                    <span className="grid size-14 shrink-0 place-items-center rounded-xl bg-[#ECFDF5] text-[#047857]">
                      <Package className="size-6" />
                    </span>
                  )}
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-medium text-[#0F172A]">{product.name}</p>
                    <p className="truncate text-xs text-slate-500">{product.seller}</p>
                    <div className="mt-2 flex flex-wrap items-center gap-2">
                      <StatusPill status={product.status} />
                      <span className="text-xs capitalize text-slate-500">
                        {product.category.replace(/-/g, " ")}
                      </span>
                    </div>
                  </div>
                </div>
                <div className="mt-3 flex items-center justify-between gap-3 border-t border-[#047857]/8 pt-3">
                  <div>
                    <p className="font-semibold text-[#0F172A]">{formatNaira(product.price)}</p>
                    <p className="text-xs text-slate-500">{product.stock} in stock</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => openEdit(product)}
                      className="flex h-9 items-center gap-1.5 rounded-full border border-[#047857]/15 px-3 text-xs font-semibold text-[#0F172A] transition hover:bg-[#047857]/6"
                    >
                      <Pencil className="size-3.5" />
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => void togglePublished(product)}
                      disabled={savingId === product.id}
                      className={cn(
                        "h-9 rounded-full px-3.5 text-xs font-semibold transition disabled:cursor-wait disabled:opacity-60",
                        product.status === "active"
                          ? "border border-[#047857]/15 text-[#047857] hover:bg-[#047857]/6"
                          : "bg-[#047857] text-[#F8FAFC] hover:bg-[#065F46]",
                      )}
                    >
                      {savingId === product.id
                        ? "Saving…"
                        : product.status === "active"
                          ? "Unpublish"
                          : "Publish"}
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </>
      )}

      {editor ? (
        <div className="fixed inset-0 z-[90] flex items-end justify-center sm:items-center">
          <button
            type="button"
            aria-label="Close product form"
            onClick={closeEditor}
            className="absolute inset-0 bg-[#0F172A]/55 backdrop-blur-[2px]"
          />
          <form
            role="dialog"
            aria-modal="true"
            aria-label={editor.form.id ? "Edit product" : "New product"}
            onSubmit={saveProduct}
            className="relative flex max-h-[92vh] w-full flex-col overflow-hidden rounded-t-3xl bg-[#F8FAFC] shadow-2xl sm:max-w-2xl sm:rounded-3xl"
          >
            <div className="flex items-start justify-between gap-4 border-b border-[#047857]/10 bg-white px-5 py-4">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#047857]">
                  {editor.form.id ? "Edit product" : "New product"}
                </p>
                <h2 className="mt-1 font-display text-xl tracking-[-0.02em]">
                  {editor.form.id ? editor.form.name || "Untitled product" : "Add to the catalogue"}
                </h2>
              </div>
              <button
                type="button"
                onClick={closeEditor}
                aria-label="Close"
                className="grid size-9 shrink-0 place-items-center rounded-full border border-[#047857]/12 bg-white text-slate-600 transition hover:bg-[#F8FAFC]"
              >
                <X className="size-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto px-5 py-5">
              <div className="grid gap-4 sm:grid-cols-2">
                <Field
                  label="Product name"
                  htmlFor="product-name"
                  error={fieldErrors.name}
                  className="sm:col-span-2"
                >
                  <input
                    id="product-name"
                    value={editor.form.name}
                    onChange={(event) => updateForm("name", event.target.value)}
                    placeholder="e.g. Trail Pack 30L"
                    required
                    minLength={2}
                    maxLength={120}
                    className={inputClass}
                  />
                </Field>

                <Field label="Category" htmlFor="product-category" error={fieldErrors.category}>
                  <select
                    id="product-category"
                    value={editor.form.category}
                    onChange={(event) => updateForm("category", event.target.value)}
                    className={inputClass}
                  >
                    {categoryOptions.map((category) => (
                      <option key={category.id} value={category.id}>
                        {category.label}
                      </option>
                    ))}
                  </select>
                </Field>

                <Field label="Status" htmlFor="product-status" hint="Drafts stay hidden from shoppers.">
                  <select
                    id="product-status"
                    value={editor.form.status}
                    onChange={(event) => updateForm("status", event.target.value)}
                    className={inputClass}
                  >
                    <option value="active">Published</option>
                    <option value="draft">Draft</option>
                  </select>
                </Field>

                <Field label="Price (₦)" htmlFor="product-price" error={fieldErrors.price}>
                  <input
                    id="product-price"
                    type="number"
                    min={0}
                    step="0.01"
                    inputMode="decimal"
                    value={editor.form.price}
                    onChange={(event) => updateForm("price", event.target.value)}
                    placeholder="12500"
                    required
                    className={inputClass}
                  />
                </Field>

                <Field
                  label="Compare-at price (₦)"
                  htmlFor="product-old-price"
                  error={fieldErrors.oldPrice}
                  hint="Optional. Shows a strikethrough and discount."
                >
                  <input
                    id="product-old-price"
                    type="number"
                    min={0}
                    step="0.01"
                    inputMode="decimal"
                    value={editor.form.oldPrice}
                    onChange={(event) => updateForm("oldPrice", event.target.value)}
                    placeholder="15000"
                    className={inputClass}
                  />
                </Field>

                <Field label="Stock" htmlFor="product-stock" hint="Units available right now.">
                  <input
                    id="product-stock"
                    type="number"
                    min={0}
                    step="1"
                    inputMode="numeric"
                    value={editor.form.stock}
                    onChange={(event) => updateForm("stock", event.target.value)}
                    className={inputClass}
                  />
                </Field>

                <Field label="Badge" htmlFor="product-badge">
                  <input
                    id="product-badge"
                    list="product-badge-suggestions"
                    value={editor.form.badge}
                    onChange={(event) => updateForm("badge", event.target.value)}
                    placeholder="New"
                    maxLength={40}
                    className={inputClass}
                  />
                  <datalist id="product-badge-suggestions">
                    {BADGE_SUGGESTIONS.map((badge) => (
                      <option key={badge} value={badge} />
                    ))}
                  </datalist>
                </Field>

                <Field label="Seller" htmlFor="product-seller">
                  <input
                    id="product-seller"
                    value={editor.form.seller}
                    onChange={(event) => updateForm("seller", event.target.value)}
                    maxLength={120}
                    className={inputClass}
                  />
                </Field>

                <Field label="Location" htmlFor="product-location">
                  <input
                    id="product-location"
                    value={editor.form.location}
                    onChange={(event) => updateForm("location", event.target.value)}
                    placeholder="Lagos"
                    maxLength={120}
                    className={inputClass}
                  />
                </Field>

                <Field label="Artwork icon" htmlFor="product-icon">
                  <select
                    id="product-icon"
                    value={editor.form.icon}
                    onChange={(event) => updateForm("icon", event.target.value)}
                    className={inputClass}
                  >
                    {ICON_CHOICES.map((choice) => (
                      <option key={choice.value} value={choice.value}>
                        {choice.label}
                      </option>
                    ))}
                  </select>
                </Field>

                <Field
                  label="Product image"
                  htmlFor="product-image-file"
                  hint="Upload to Cloudflare R2, or leave empty to use the artwork icon. Maximum 10 MB."
                  className="sm:col-span-2"
                >
                  <input
                    id="product-image-file"
                    type="file"
                    accept="image/jpeg,image/png,image/webp,image/gif,image/avif"
                    disabled={uploadingImage}
                    onChange={(event) => {
                      const file = event.target.files?.[0];
                      if (file) void uploadProductImage(file);
                      event.currentTarget.value = "";
                    }}
                    className="block w-full rounded-xl border border-[#047857]/15 bg-white px-3 py-2 text-sm file:mr-3 file:rounded-lg file:border-0 file:bg-[#047857] file:px-3 file:py-2 file:text-sm file:font-semibold file:text-white"
                  />
                </Field>

                {uploadingImage ? (
                  <p className="sm:col-span-2 text-sm font-medium text-[#047857]">Uploading image to R2…</p>
                ) : null}

                {editor.form.image ? (
                  <div className="sm:col-span-2">
                    <img
                      src={editor.form.image}
                      alt="Product preview"
                      className="h-32 w-full rounded-xl border border-[#047857]/10 object-cover"
                    />
                  </div>
                ) : null}

                <Field
                  label="Short description"
                  htmlFor="product-blurb"
                  className="sm:col-span-2"
                >
                  <textarea
                    id="product-blurb"
                    value={editor.form.blurb}
                    onChange={(event) => updateForm("blurb", event.target.value)}
                    rows={3}
                    maxLength={320}
                    placeholder="What makes this product worth packing?"
                    className="w-full rounded-xl border border-[#047857]/15 bg-white px-3 py-2.5 text-sm text-[#0F172A] outline-none transition placeholder:text-slate-400 focus:border-[#047857] focus:ring-2 focus:ring-[#047857]/10"
                  />
                </Field>

                <Field
                  label="Specs"
                  htmlFor="product-specs"
                  hint="Separate each spec with a comma."
                  className="sm:col-span-2"
                >
                  <input
                    id="product-specs"
                    value={editor.form.specs}
                    onChange={(event) => updateForm("specs", event.target.value)}
                    placeholder="Water resistant, 30L, Recycled fabric"
                    className={inputClass}
                  />
                </Field>

                <label className="flex items-center gap-3 rounded-xl border border-[#047857]/12 bg-white px-3.5 py-3 sm:col-span-2">
                  <input
                    type="checkbox"
                    checked={editor.form.express}
                    onChange={(event) => updateForm("express", event.target.checked)}
                    className="size-4 accent-[#047857]"
                  />
                  <span className="text-sm text-[#0F172A]">
                    Offer express delivery on this product
                  </span>
                </label>
              </div>

              {formError ? (
                <p role="alert" className="mt-4 text-sm font-medium text-[#B42225]">
                  {formError}
                </p>
              ) : null}

              {confirmingDelete ? (
                <div className="mt-4 rounded-2xl border border-[#B42225]/25 bg-[#FEF2F2] p-4">
                  <p className="text-sm font-semibold text-[#B42225]">
                    Delete this product for good?
                  </p>
                  <p className="mt-1 text-xs leading-relaxed text-[#8f1b1e]">
                    It will be removed from the storefront immediately. Past orders keep their
                    records.
                  </p>
                  <div className="mt-3 flex gap-2">
                    <button
                      type="button"
                      onClick={() => void deleteProduct()}
                      disabled={saving}
                      className="h-9 rounded-full bg-[#B42225] px-3.5 text-xs font-semibold text-white transition hover:bg-[#8f1b1e] disabled:opacity-60"
                    >
                      {saving ? "Deleting…" : "Yes, delete it"}
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmingDelete(false)}
                      className="h-9 rounded-full border border-[#B42225]/25 px-3.5 text-xs font-semibold text-[#B42225]"
                    >
                      Keep product
                    </button>
                  </div>
                </div>
              ) : null}
            </div>

            <div className="flex flex-col-reverse gap-2 border-t border-[#047857]/10 bg-white px-5 pb-[max(1rem,env(safe-area-inset-bottom))] pt-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-center gap-2">
                {editor.form.id ? (
                  <button
                    type="button"
                    onClick={() => setConfirmingDelete(true)}
                    disabled={saving}
                    className="flex h-10 items-center gap-1.5 rounded-full px-3 text-[13px] font-semibold text-[#B42225] transition hover:bg-[#B42225]/6 disabled:opacity-60"
                  >
                    <Trash2 className="size-4" />
                    Delete
                  </button>
                ) : null}
              </div>
              <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                <button
                  type="button"
                  onClick={closeEditor}
                  disabled={saving}
                  className="h-11 rounded-full border border-[#047857]/15 px-4 text-sm font-semibold text-[#0F172A] transition hover:bg-[#047857]/6 disabled:opacity-60"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="flex h-11 items-center justify-center gap-2 rounded-full bg-[#047857] px-5 text-sm font-semibold text-white transition hover:bg-[#065F46] disabled:opacity-60"
                >
                  {saving ? <Loader2 className="size-4 animate-spin" /> : null}
                  {editor.form.id ? "Save changes" : "Add product"}
                </button>
              </div>
            </div>
          </form>
        </div>
      ) : null}
    </section>
  );
}
