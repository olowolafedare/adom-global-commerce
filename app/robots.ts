import { MetadataRoute } from "next";
import { siteOrigin } from "@/lib/site";

const BASE_URL = siteOrigin();

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: [
        "/api/",
        "/account/",
        "/seller/",
        "/admin/",
        "/cart",
        "/checkout",
        "/auth/",
        "/_next/",
        "/static/",
      ],
    },
    sitemap: `${BASE_URL}/sitemap.xml`,
    host: BASE_URL,
  };
}