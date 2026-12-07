import React, { StrictMode, type ErrorInfo, type ReactNode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter, Route, Routes } from "react-router";
import AdomPlatformLanding from "./pages/AdomPlatformLanding";
import AccountPage from "./pages/AccountPage";
import AccountProfile from "./pages/AccountProfile";
import AccountOrders from "./pages/AccountOrders";
import AccountAddresses from "./pages/AccountAddresses";
import AdminPage from "./pages/AdminPage";
import CartPage from "./pages/CartPage";
import CategoryPage from "./pages/CategoryPage";
import ProductDetailPage from "./pages/ProductDetailPage";
import SellPage from "./pages/SellPage";
import { AdomProvider } from "./context/adom";
import "./index.css";

function newCorrelationId(): string {
  try {
    return globalThis.crypto.randomUUID();
  } catch {
    return `err-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
  }
}


function logDiagnostics(
  scope: string,
  error: Error,
  info: ErrorInfo,
  correlationId: string,
) {
  const route =
    typeof window !== "undefined" ? window.location.pathname + window.location.search : "";
  console.error(
    `[adom] ${scope} failed`,
    JSON.stringify({
      correlationId,
      route,
      message: error?.message ?? "Unknown error",
      stack: error?.stack ?? "",
      componentStack: info?.componentStack ?? "",
    }),
  );
}

function ErrorScreen({ correlationId }: { correlationId: string }) {
  return (
    <main className="flex min-h-screen items-center justify-center bg-[#F8FAFC] px-6 text-[#0F172A]">
      <section className="max-w-md rounded-3xl border border-[#047857]/15 bg-white p-8 text-center shadow-xl">
        <p className="text-sm font-semibold uppercase tracking-[0.2em] text-[#047857]">Adom</p>
        <h1 className="mt-3 font-display text-2xl">We hit a snag loading this page.</h1>
        <p className="mt-2 text-sm leading-relaxed text-slate-600">
          Your saved cart is still on this device Reload to try again
        </p>
        <p className="mt-3 text-[11px] uppercase tracking-wider text-slate-400">
          Reference {correlationId}
        </p>
        <button
          type="button"
          onClick={() => window.location.reload()}
          className="mt-6 rounded-full bg-[#047857] px-5 py-3 text-sm font-semibold text-white hover:bg-[#065F46]"
        >
          Reload Adom
        </button>
      </section>
    </main>
  );
}

class AppErrorBoundary extends React.Component<
  { children: ReactNode },
  { hasError: boolean; correlationId: string }
> {
  state = { hasError: false, correlationId: "" };

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    const correlationId = newCorrelationId();
    logDiagnostics("app", error, info, correlationId);
    this.setState({ correlationId });
  }

  render() {
    if (this.state.hasError) {
      return <ErrorScreen correlationId={this.state.correlationId} />;
    }
    return this.props.children;
  }
}


class RouteErrorBoundary extends React.Component<
  { children: ReactNode; route: string },
  { hasError: boolean; correlationId: string }
> {
  state = { hasError: false, correlationId: "" };

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    const correlationId = newCorrelationId();
    logDiagnostics(`route:${this.props.route}`, error, info, correlationId);
    this.setState({ correlationId });
  }

  render() {
    if (this.state.hasError) {
      return <ErrorScreen correlationId={this.state.correlationId} />;
    }
    return this.props.children;
  }
}

function App() {
  return (
    <AppErrorBoundary>
      <AdomProvider>
        <BrowserRouter>
          <Routes>
            <Route path="category/:categoryId" element={<RouteErrorBoundary route="category"><CategoryPage /></RouteErrorBoundary>} />
            <Route path="product/:productId" element={<RouteErrorBoundary route="product"><ProductDetailPage /></RouteErrorBoundary>} />
            <Route path="sell" element={<RouteErrorBoundary route="sell"><SellPage /></RouteErrorBoundary>} />
            <Route
              path="account"
              element={
                <RouteErrorBoundary route="account">
                  <AccountPage />
                </RouteErrorBoundary>
              }
            />
            <Route
              path="account/profile"
              element={
                <RouteErrorBoundary route="account/profile">
                  <AccountProfile />
                </RouteErrorBoundary>
              }
            />
            <Route
              path="account/orders"
              element={
                <RouteErrorBoundary route="account/orders">
                  <AccountOrders />
                </RouteErrorBoundary>
              }
            />
            <Route
              path="account/addresses"
              element={
                <RouteErrorBoundary route="account/addresses">
                  <AccountAddresses />
                </RouteErrorBoundary>
              }
            />
            <Route
              path="admin"
              element={
                <RouteErrorBoundary route="admin">
                  <AdminPage />
                </RouteErrorBoundary>
              }
            />
            <Route
              path="cart"
              element={
                <RouteErrorBoundary route="cart">
                  <CartPage />
                </RouteErrorBoundary>
              }
            />
            <Route
              path="*"
              element={
                <RouteErrorBoundary route="storefront">
                  <AdomPlatformLanding />
                </RouteErrorBoundary>
              }
            />
          </Routes>
        </BrowserRouter>
      </AdomProvider>
    </AppErrorBoundary>
  );
}

const rootElement = document.getElementById("root");
if (!rootElement) throw new Error("Missing #root element in index.html");

createRoot(rootElement).render(
  <StrictMode>
    <App />
  </StrictMode>,
);