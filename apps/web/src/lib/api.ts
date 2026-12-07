import type { Product } from "./catalog";

export type ApiUser = {
  id: string;
  email: string;
  name: string | null;
  avatarUrl: string | null;
  provider: "email" | "google" | string;
  role: string;
  createdAt: string | null;
};

export type ApiOrder = {
  id: string;
  ref: string;
  items: { id: string; name: string; image: string | null; qty: number; price: number; lineTotal: number }[];
  subtotal: number;
  deliveryFee: number;
  total: number;
  currency: string;
  status: string;
  createdAt: string;
};

export type ApiConfig = {
  googleClientId: string | null;
  currency: string;
  deliveryFee: number;
  freeDeliveryFrom: number;
};

export type ApiCategory = { id: string; label: string; product_count?: number };

export type ApiAdminOrder = {
  id: string;
  reference: string;
  status: string;
  total: number;
  currency: string;
  createdAt: string;
  address: string;
  city: string;
  phone: string | null;
  itemCount: number;
  customer: { name: string | null; email: string | null };
};

export type ApiAdminProduct = {
  id: string;
  name: string;
  category: string;
  seller: string;
  status: string;
  express: boolean;
  rating: number;
  reviews: number;
  price: number;
  oldPrice: number | null;
  available: boolean;
  image: string | null;
  stock: number;
  location: string | null;
  badge: string | null;
  icon: string;
  blurb: string;
  specs: string[];
};

export type ApiAdminCategory = { id: string; label: string; icon: string | null };

export type ApiAdminProductInput = {
  name: string;
  category: string;
  seller: string;
  location: string;
  badge: string;
  icon: string;
  status: string;
  express: boolean;
  image: string | null;
  blurb: string;
  specs: string[];
  price: number;
  oldPrice: number | null;
  stock: number;
};

export type ApiAdminStats = {
  revenue: number;
  orders: number;
  openOrders: number;
  customers: number;
  products: number;
  liveProducts: number;
};

export type ApiCustomer = {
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

export class ApiError extends Error {
  status: number;
  fieldErrors?: Record<string, string>;

  constructor(status: number, message: string, fieldErrors?: Record<string, string>) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.fieldErrors = fieldErrors;
  }
}

const BASE = (import.meta.env.VITE_API_URL as string | undefined)?.replace(/\/$/, "") ?? "";

const FETCH_TIMEOUT_MS = 30000;

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  let response: Response;
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);

  try {
    response = await fetch(`${BASE}${path}`, {
      ...init,
      credentials: "include",
      signal: controller.signal,
      headers: {
        Accept: "application/json",
        "Content-Type": "application/json",
        ...(init?.headers ?? {}),
      },
    });
  } catch (error) {
    clearTimeout(timeout);
    if (error instanceof DOMException && error.name === "AbortError") {
      throw new ApiError(0, "The Adom service took too long to respond Please try again.");
    }
    throw new ApiError(
      0,
      "Can't reach the Adom service Start it with `npm run dev:api` and try again.",
    );
  } finally {
    clearTimeout(timeout);
  }

  let payload:
    | (Record<string, unknown> & { error?: string; fieldErrors?: Record<string, string> })
    | null = null;
  const contentType = response.headers.get("content-type") ?? "";
  if (contentType.includes("application/json")) {
    payload = (await response.json().catch(() => null)) as
      | (Record<string, unknown> & { error?: string; fieldErrors?: Record<string, string> })
      | null;
  } else {
    const text = await response.text().catch(() => "");
    if (text.trim()) {
      payload = { error: text.trim() };
    }
  }

  if (!response.ok) {
    throw new ApiError(
      response.status,
      payload?.error ?? `Request failed (${response.status}) Please try again.`,
      payload?.fieldErrors,
    );
  }

  if (payload === null || typeof payload !== "object") {
    throw new ApiError(response.status, "The Adom service returned an invalid response Please try again.");
  }

  return payload as T;
}

export const api = {
  config: () => request<ApiConfig>("/api/config"),

  categories: async () => {
    const result = await request<{ categories?: ApiCategory[]; source?: "database" | "bundled" }>(
      "/api/categories",
    );
    if (!Array.isArray(result.categories)) {
      throw new ApiError(502, "The Adom service returned an invalid category list Please try again.");
    }
    return { categories: result.categories, source: result.source };
  },

  me: () => request<{ user: ApiUser | null }>("/api/auth/session"),

  login: (body: { xedruoId: string; password: string }) =>
    request<{ user: ApiUser }>("/api/auth/login", {
      method: "POST",
      body: JSON.stringify(body),
    }),

  register: (body: { name: string; phoneNumber: string; countryCode: string; email?: string; password: string; returnTo?: string }) =>
    request<{
      user?: ApiUser;
      next?: string;
    }>("/api/auth/register", {
      method: "POST",
      body: JSON.stringify(body),
    }),

  googleLogin: (next?: string) =>
    request<{ authorizationUrl: string }>("/api/auth/google/login" + (next ? `?next=${encodeURIComponent(next)}` : ""), {
      method: "POST",
      body: JSON.stringify({}),
    }),

  googleRegister: (next?: string) =>
    request<{ authorizationUrl: string }>("/api/auth/google/register" + (next ? `?next=${encodeURIComponent(next)}` : ""), {
      method: "POST",
      body: JSON.stringify({}),
    }),

  logout: () => request<{ ok: boolean }>("/api/auth/logout", { method: "POST" }),

  product: async (id: string) => request<Product>(`/api/products/${encodeURIComponent(id)}`),

  uploadSellerProductImage: async (file: File) => {
    const form = new FormData();
    form.append("file", file);
    const response = await fetch(`${BASE}/api/seller/products/media`, { method: "POST", credentials: "include", body: form });
    const payload = (await response.json().catch(() => null)) as { publicUrl?: string; error?: string } | null;
    if (!response.ok || !payload?.publicUrl) throw new ApiError(response.status, payload?.error ?? "Could not upload this product photo.");
    return { publicUrl: payload.publicUrl };
  },

  createSellerProduct: (body: { name: string; category: string; description: string; condition: string; brand: string; model: string; price: number; currency: string; priceType: string; minimumOffer: number | null; location: string; country: string; buyerScope: string; deliveryFee: number; deliveryMode: string; deliveryTime: string; quantity: number; imageUrls: string[]; warranty: string; returnPolicy: string }) => request<{ ok: boolean; product: Product }>("/api/seller/products", { method: "POST", body: JSON.stringify(body) }),

  products: async (params?: { category?: string; q?: string; express?: boolean }) => {
    const search = new URLSearchParams();
    if (params?.category && params.category !== "all") search.set("category", params.category);
    if (params?.q) search.set("q", params.q);
    if (params?.express) search.set("express", "1");
    const query = search.toString();
    const result = await request<{ products: Product[]; source?: "database" | "bundled" }>(
      `/api/products${query ? `?${query}` : ""}`,
    );
    if (
      !Array.isArray(result.products) ||
      !result.products.every(
        (product) =>
          product &&
          typeof product.id === "string" &&
          typeof product.name === "string" &&
          typeof product.price === "number" &&
          typeof product.category === "string",
      )
    ) {
      throw new ApiError(502, "The Adom service returned an invalid catalogue Showing the saved catalogue instead.");
    }
    return result;
  },

  cart: async () => {
    const result = await request<{
      items: {
        id?: string;
        qty?: number;
        productId?: string;
        quantity?: number;
        name?: string;
        price?: number;
        priceKobo?: number;
      }[];
    }>("/api/cart");
    const items = (Array.isArray(result.items) ? result.items : [])
      .map((item) => ({
        id: item.id ?? item.productId ?? "",
        qty: Number(item.qty ?? item.quantity ?? 0),
        name: typeof item.name === "string" ? item.name : null,
        priceKobo: Number(item.priceKobo ?? Number(item.price ?? 0) * 100),
      }))
      .filter((item) => item.id);
    return { items };
  },

  customers: () => request<{ customer: ApiCustomer; role: string }>("/api/customers"),

  updateProfile: (
    profile: Partial<{
      recipient: string;
      phone: string;
      address: string;
      city: string;
      region: string | null;
      countryCode: string;
    }>,
  ) =>
    request<{ ok: boolean; customer?: ApiCustomer }>("/api/customers/profile", {
      method: "PATCH",
      body: JSON.stringify(profile),
    }),

  saveCart: (items: { id: string; qty: number }[]) =>
    request<{ ok: boolean }>("/api/cart", {
      method: "PUT",
      body: JSON.stringify({
        items: items.map((item) => ({ productId: item.id, quantity: item.qty })),
      }),
    }),

  addresses: () => request<{ addresses: {
    id: string; label: string; recipient: string | null; phone: string | null;
    address: string; city: string; region: string | null; country_code: string; is_default: boolean;
  }[] }>("/api/addresses"),

  saveAddress: (body: { label?: string; address: string; city: string; phone?: string; region?: string; countryCode?: string; isDefault?: boolean }) =>
    request<{ address: { id: string } }>("/api/addresses", { method: "POST", body: JSON.stringify(body) }),

  createOrder: (body: {
    items: { id: string; qty: number }[];
    address: string;
    city?: string;
    phone?: string;
  }) =>
    request<{ order: ApiOrder }>("/api/orders", {
      method: "POST",
      body: JSON.stringify(body),
    }),

  orders: () =>
    request<{
      orders: {
        id: string;
        reference: string;
        stage: string;
        total: number;
        placedAt: string | null;
      }[];
    }>("/api/orders"),

  adminOverview: () =>
    request<{ stats: ApiAdminStats; recentOrders: ApiAdminOrder[] }>("/api/admin/overview"),

  adminOrders: (params?: { status?: string; q?: string }) => {
    const search = new URLSearchParams();
    if (params?.status && params.status !== "all") search.set("status", params.status);
    if (params?.q) search.set("q", params.q);
    const query = search.toString();
    return request<{ orders: ApiAdminOrder[] }>(
      `/api/admin/orders${query ? `?${query}` : ""}`,
    );
  },

  adminSetOrderStatus: (id: string, status: string) =>
    request<{ ok: boolean; order: { id: string; reference: string; status: string } }>(
      `/api/admin/orders/${encodeURIComponent(id)}/status`,
      { method: "PATCH", body: JSON.stringify({ status }) },
    ),

  adminProducts: (params?: { status?: string; q?: string }) => {
    const search = new URLSearchParams();
    if (params?.status && params.status !== "all") search.set("status", params.status);
    if (params?.q) search.set("q", params.q);
    const query = search.toString();
    return request<{ products: ApiAdminProduct[] }>(
      `/api/admin/products${query ? `?${query}` : ""}`,
    );
  },

  adminSetProductStatus: (id: string, status: string) =>
    request<{ ok: boolean; product: { id: string; name: string; status: string } }>(
      `/api/admin/products/${encodeURIComponent(id)}/status`,
      { method: "PATCH", body: JSON.stringify({ status }) },
    ),

  adminCategories: () =>
    request<{ categories: ApiAdminCategory[] }>("/api/admin/categories"),

  adminUploadProductImage: async (file: File) => {
    const form = new FormData();
    form.append("file", file);
    const response = await fetch(`${BASE}/api/admin/products/media`, {
      method: "POST",
      credentials: "include",
      body: form,
    });
    const payload = (await response.json().catch(() => null)) as
      | { key?: string; publicUrl?: string; error?: string }
      | null;
    if (!response.ok) {
      throw new ApiError(response.status, payload?.error ?? "Could not upload the product image.");
    }
    if (!payload?.publicUrl) {
      throw new ApiError(502, "The upload service did not return a public image URL.");
    }
    return payload as { key: string; publicUrl: string };
  },

  adminCreateProduct: (body: ApiAdminProductInput) =>
    request<{ ok: boolean; product: { id: string; name: string; status: string } }>(
      "/api/admin/products",
      { method: "POST", body: JSON.stringify(body) },
    ),

  adminUpdateProduct: (id: string, body: ApiAdminProductInput) =>
    request<{ ok: boolean; product: { id: string; name: string; status: string } }>(
      `/api/admin/products/${encodeURIComponent(id)}`,
      { method: "PATCH", body: JSON.stringify(body) },
    ),

  adminDeleteProduct: (id: string) =>
    request<{ ok: boolean }>(`/api/admin/products/${encodeURIComponent(id)}`, {
      method: "DELETE",
    }),
};
