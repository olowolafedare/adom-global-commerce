import React, { StrictMode, type ErrorInfo, type ReactNode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter, Route, Routes } from "react-router";
import AdomPlatformLanding from "./pages/AdomPlatformLanding";
import AccountPage from "./pages/AccountPage";
import { AdomProvider } from "./context/adom";
import "./index.css";

class AppErrorBoundary extends React.Component<
  { children: ReactNode },
  { hasError: boolean }
> {
  state = { hasError: false };

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error("Adom application render failed", error, info.componentStack);
  }

  render() {
    if (this.state.hasError) {
      return (
        <main className="flex min-h-screen items-center justify-center bg-[#F8FAFC] px-6 text-[#0F172A]">
          <section className="max-w-md rounded-3xl border border-[#047857]/15 bg-white p-8 text-center shadow-xl">
            <p className="text-sm font-semibold uppercase tracking-[0.2em] text-[#047857]">Adom</p>
            <h1 className="mt-3 font-display text-2xl">We hit a snag loading this page.</h1>
            <p className="mt-2 text-sm leading-relaxed text-slate-600">
              Your saved cart is still on this device. Reload to try again.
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
    return this.props.children;
  }
}

function App() {
  return (
    <AppErrorBoundary>
      <AdomProvider>
        <BrowserRouter>
          <Routes>
            <Route path="account" element={<AccountPage />} />
            <Route path="*" element={<AdomPlatformLanding />} />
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
