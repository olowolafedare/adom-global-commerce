import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { toast } from "sonner";

import {
  DELIVERY_FEE,
  FREE_DELIVERY_FROM,
  PRODUCT_CATALOGUE,
  type Product,
} from "@/lib/catalog";
import { api, type ApiOrder, type ApiUser } from "@/lib/api";

export type AuthMode = "signin" | "signup";
type CartLine = { id: string; qty: number };

type CheckoutDetails = { address: string; city: string; phone: string };

type AdomContextValue = {
  user: ApiUser | null;
  authLoading: boolean;
  authOpen: boolean;
  authMode: AuthMode;
  authError: string | null;
  authNext: string | null;
  openAuth: (mode?: AuthMode, next?: string) => void;
  closeAuth: () => void;
  changeAuthMode: (mode: AuthMode) => void;
  signIn: (xedruoId: string, password: string) => Promise<void>;
  signUp: (name: string, phoneNumber: string, countryCode: string, password: string) => Promise<void>;
  signInWithGoogle: (next?: string) => Promise<void>;
  signUpWithGoogle: (next?: string) => Promise<void>;
  signOut: () => Promise<void>;
  cart: CartLine[];
  cartLines: { product: Product; qty: number }[];
  cartCount: number;
  cartOpen: boolean;
  setCartOpen: (open: boolean) => void;
  addToCart: (product: Product) => void;
  setQty: (id: string, qty: number) => void;
  removeLine: (id: string) => void;
  clearCart: () => void;
  subtotal: number;
  deliveryFee: number;
  total: number;
  lastOrder: ApiOrder | null;
  placeOrder: (details: CheckoutDetails) => Promise<ApiOrder>;
};

const CART_KEY = "adom.cart.v2";

const AdomContext = createContext<AdomContextValue | null>(null);

function readCart(): CartLine[] {
  try {
    const parsed = JSON.parse(localStorage.getItem(CART_KEY) ?? "[]");
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((line) => line && typeof line.id === "string" && line.id.length > 0)
      .map((line) => ({
        id: line.id as string,
        qty: Math.min(20, Math.max(1, Math.floor(Number(line.qty) || 1))),
      }));
  } catch {
    return [];
  }
}

export function AdomProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<ApiUser | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [authOpen, setAuthOpen] = useState(() => {
    const params = new URLSearchParams(window.location.search);
    return params.has("auth_error") || params.has("auth");
  });
  const [authMode, setAuthMode] = useState<AuthMode>("signin");
  const [authNext, setAuthNext] = useState<string | null>(null);
  const [cart, setCart] = useState<CartLine[]>(readCart);
  const [serverProducts, setServerProducts] = useState<Product[]>([]);
  const [cartCloudReadySubject, setCartCloudReadySubject] = useState<string | null>(null);
  const [cartOpen, setCartOpen] = useState(false);
  const [lastOrder, setLastOrder] = useState<ApiOrder | null>(null);

  useEffect(() => {
    let alive = true;
    const params = new URLSearchParams(window.location.search);
    const success = params.get("auth");
    const error = params.get("auth_error");
    if (success || error) {
      window.history.replaceState({}, document.title, window.location.pathname);
    }
    if (success === "registered") {
      toast.success("Account created successfully Welcome to Adom.");
    }
    api
      .me()
      .then((result) => {
        if (alive) setUser(result.user);
      })
      .catch(() => {
        /* The API may not be running yet; the storefront still works */
      })
      .finally(() => {
        if (alive) setAuthLoading(false);
      });
    return () => {
      alive = false;
    };
  }, []);

  const authError = (() => {
    const params = new URLSearchParams(window.location.search);
    return params.get("auth_error") || null;
  })();

  useEffect(() => {
    let alive = true;
    api
      .products()
      .then((result) => {
        if (alive && result.products.length) setServerProducts(result.products);
      })
      .catch(() => {
        /* The bundled catalogue keeps the cart usable offline */
      });
    return () => {
      alive = false;
    };
  }, []);

  // Products created in the admin console are not in the bundled catalogue, so
  // resolve cart lines against the live catalogue first
  const productIndex = useMemo(
    () =>
      new Map<string, Product>(
        [...PRODUCT_CATALOGUE, ...serverProducts].map((product) => [product.id, product]),
      ),
    [serverProducts],
  );

  useEffect(() => {
    if (!user) return;
    const subject = user.id;
    let alive = true;
    api.cart().then(({ items }) => {
      if (!alive) return;
      setCart((current) => {
        const merged = new Map(items.map((item) => [item.id, item.qty]));
        for (const line of current) merged.set(line.id, Math.max(merged.get(line.id) ?? 0, line.qty));
        return [...merged].map(([id, qty]) => ({ id, qty }));
      });
    }).catch(() => {
      // The local cart remains usable when the remote cart endpoint is temporarily unavailable
    }).finally(() => {
      if (alive) setCartCloudReadySubject(subject);
    });
    return () => {
      alive = false;
    };
  }, [user]);

  useEffect(() => {
    try {
      localStorage.setItem(CART_KEY, JSON.stringify(cart));
    } catch {
      /* Private mode can block storage; the cart still works for this session */
    }
  }, [cart]);

  useEffect(() => {
    if (!user || cartCloudReadySubject !== user.id) return;
    api.saveCart(cart).catch(() => {
      // Cart changes stay available locally and will be retried on the next edit/sign-in
    });
  }, [cart, cartCloudReadySubject, user]);

  const openAuth = useCallback((mode: AuthMode = "signin", next?: string) => {
    setAuthMode(mode);
    setAuthNext(next ?? null);
    setAuthOpen(true);
  }, []);

  const closeAuth = useCallback(() => setAuthOpen(false), []);
  const changeAuthMode = useCallback((mode: AuthMode) => setAuthMode(mode), []);

  const signIn = useCallback(async (xedruoId: string, password: string) => {
    await api.login({ xedruoId, password });
    const session = await api.me();
    if (!session.user) throw new Error("Central Auth sign-in could not restore the Adom session.");
    setUser(session.user);
    setAuthOpen(false);
    toast.success("Welcome back.", { description: session.user.email });
  }, []);

  const signUp = useCallback(async (name: string, phoneNumber: string, countryCode: string, password: string) => {
    const result = await api.register({ name, phoneNumber, countryCode, password });
    if (result.next === "google_link") {
      const google = await api.googleRegister();
      window.location.assign(google.authorizationUrl);
      return;
    }
    if (result.user) {
      setUser(result.user);
      setAuthOpen(false);
      toast.success("Welcome to Adom.", { description: result.user.email });
    }
  }, []);

  const signInWithGoogle = useCallback(async (next?: string) => {
    const result = await api.googleLogin(next);
    window.location.assign(result.authorizationUrl);
  }, []);

  const signUpWithGoogle = useCallback(async (next?: string) => {
    const result = await api.googleRegister(next);
    window.location.assign(result.authorizationUrl);
  }, []);

  const signOut = useCallback(async () => {
    try {
      await api.logout();
    } catch {
      /* Always clear the local session view */
    }
    setUser(null);
    setCartCloudReadySubject(null);
    toast("Signed out", { description: "Your cart is still saved on this device." });
  }, []);

  const addToCart = useCallback((product: Product) => {
    setCart((current) => {
      const existing = current.find((line) => line.id === product.id);
      if (existing) {
        if (existing.qty >= Math.max(1, product.stock)) {
          toast(`Only ${product.stock} left in stock`, { description: product.name });
          return current;
        }
        return current.map((line) =>
          line.id === product.id ? { ...line, qty: line.qty + 1 } : line,
        );
      }
      return [...current, { id: product.id, qty: 1 }];
    });
    toast.success("Added to your pack", { description: product.name });
  }, []);

  const setQty = useCallback(
    (id: string, qty: number) => {
      setCart((current) => {
        if (qty <= 0) return current.filter((line) => line.id !== id);
        const product = productIndex.get(id);
        const max = product ? Math.max(1, product.stock) : 20;
        return current.map((line) =>
          line.id === id ? { ...line, qty: Math.min(Math.floor(qty), max, 20) } : line,
        );
      });
    },
    [productIndex],
  );

  const removeLine = useCallback((id: string) => {
    setCart((current) => current.filter((line) => line.id !== id));
  }, []);

  const clearCart = useCallback(() => setCart([]), []);

  const cartLines = useMemo(
    () =>
      cart
        .map((line) => {
          const product = productIndex.get(line.id);
          return product ? { product, qty: line.qty } : null;
        })
        .filter((line): line is { product: Product; qty: number } => Boolean(line)),
    [cart, productIndex],
  );

  const cartCount = useMemo(
    () => cartLines.reduce((sum, line) => sum + line.qty, 0),
    [cartLines],
  );

  const subtotal = useMemo(
    () => cartLines.reduce((sum, line) => sum + line.product.price * line.qty, 0),
    [cartLines],
  );

  const deliveryFee = (() => {
    if (!cartLines.length) return 0;
    const fallbackFee = subtotal >= FREE_DELIVERY_FROM ? 0 : DELIVERY_FEE;
    const bySeller = new Map<string, number>();
    for (const line of cartLines) {
      const key = line.product.seller || line.product.id;
      const fee = line.product.deliveryMode === "pickup" ? 0 : line.product.deliveryFee ?? fallbackFee;
      bySeller.set(key, Math.max(bySeller.get(key) ?? 0, fee));
    }
    return [...bySeller.values()].reduce((sum, fee) => sum + fee, 0);
  })();
  const total = subtotal + deliveryFee;

  const placeOrder = useCallback(
    async (details: CheckoutDetails) => {
      if (!user) {
        setCartOpen(false);
        openAuth("signin");
        throw new Error("Sign in to finish your order; your pack is saved.");
      }
      const { order } = await api.createOrder({
        ...details,
        items: cart.map((line) => ({ id: line.id, qty: line.qty })),
      });
      setCart([]);
      setLastOrder(order);
      toast.success(`Order ${order.ref} placed`, {
        description: "A courier will be assigned near you shortly.",
      });
      return order;
    },
    [cart, openAuth, user],
  );

  const value = useMemo<AdomContextValue>(
    () => ({
      user,
      authLoading,
      authOpen,
      authMode,
      authError,
      authNext,
      openAuth,
      closeAuth,
      changeAuthMode,
      signIn,
      signUp,
      signInWithGoogle,
      signUpWithGoogle,
      signOut,
      cart,
      cartLines,
      cartCount,
      cartOpen,
      setCartOpen,
      addToCart,
      setQty,
      removeLine,
      clearCart,
      subtotal,
      deliveryFee,
      total,
      lastOrder,
      placeOrder,
    }),
    [
      user,
      authLoading,
      authOpen,
      authMode,
      authError,
      authNext,
      openAuth,
      closeAuth,
      changeAuthMode,
      signIn,
      signUp,
      signInWithGoogle,
      signUpWithGoogle,
      signOut,
      cart,
      cartLines,
      cartCount,
      cartOpen,
      addToCart,
      setQty,
      removeLine,
      clearCart,
      subtotal,
      deliveryFee,
      total,
      lastOrder,
      placeOrder,
    ],
  );

  return <AdomContext.Provider value={value}>{children}</AdomContext.Provider>;
}

export function useAdom() {
  const context = useContext(AdomContext);
  if (!context) throw new Error("useAdom must be used inside <AdomProvider>.");
  return context;
}
