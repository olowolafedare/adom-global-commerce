import type { ReactNode } from "react";

// Seller pages render their own SiteHeader/navigation and gate themselves
// (see each page's currentUser/seller checks). This layout intentionally
// adds no second header or gate — a layout-level gate here previously
// blocked /seller/register itself for non-sellers, and nested <html>/<body>
// wrappers made every seller page render as a broken duplicate document.
export default function SellerLayout({ children }: { children: ReactNode }) {
  return <>{children}</>;
}
