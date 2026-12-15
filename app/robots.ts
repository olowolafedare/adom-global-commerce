import { MetadataRoute } from "next";

const BASE_URL = "https://adom-global-commerce.xedruo.com";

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