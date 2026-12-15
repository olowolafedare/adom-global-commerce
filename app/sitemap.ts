import { MetadataRoute } from "next";
import { siteOrigin } from "@/lib/site";

const BASE_URL = siteOrigin();

const staticRoutes = [
  "",
  "/cart",
  "/checkout",
  "/search",
  "/account",
  "/account/orders",
  "/account/addresses",
  "/account/wishlist",
  "/account/profile",
  "/account/settings",
  "/seller/register",
  "/seller/dashboard",
  "/seller/products",
  "/seller/orders",
  "/seller/earnings",
  "/seller/payouts",
  "/seller/store",
  "/seller/settings",
  "/admin",
  "/admin/products",
  "/admin/orders",
  "/admin/sellers",
  "/admin/customers",
  "/admin/commissions",
  "/admin/payouts",
  "/admin/refunds",
  "/admin/disputes",
  "/admin/categories",
  "/admin/settings",
];

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const staticUrls = staticRoutes.map((route) => ({
    url: `${BASE_URL}${route}`,
    lastModified: new Date(),
    changeFrequency: "daily" as const,
    priority: route === "" ? 1 : 0.7,
  }));

  return staticUrls;
}