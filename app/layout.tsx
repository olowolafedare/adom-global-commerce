import { Metadata } from "next";
import "./globals.css";
import { generateOrganizationSchema, generateWebSiteSchema } from "@/lib/structured-data";
import { siteOrigin } from "@/lib/site";
import { JsonLd } from "@/components/JsonLd";
import { MobileTabBar } from "@/components/MobileTabBar";

export async function generateMetadata(): Promise<Metadata> {
  return {
    metadataBase: new URL(siteOrigin()),
    title: "Adom Global Commerce - Multi-Vendor Marketplace",
    description: "Shop from verified sellers across categories. Secure payments, seller-managed delivery, and buyer protection.",
    keywords: ["marketplace", "multi-vendor", "ecommerce", "Nigeria", "online shopping"],
    authors: [{ name: "Adom Global Commerce" }],
    creator: "Adom Global Commerce",
    publisher: "Adom Global Commerce",
    robots: {
      index: true,
      follow: true,
      googleBot: {
        index: true,
        follow: true,
        "max-video-preview": -1,
        "max-image-preview": "large",
        "max-snippet": -1,
      },
    },
    openGraph: {
      type: "website",
      locale: "en_NG",
      url: siteOrigin(),
      siteName: "Adom Global Commerce",
      title: "Adom Global Commerce - Multi-Vendor Marketplace",
      description: "Shop from verified sellers across categories. Secure payments, seller-managed delivery, and buyer protection.",
      images: [
        {
          url: "/og-default.png",
          width: 1200,
          height: 630,
          alt: "Adom Global Commerce Marketplace",
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title: "Adom Global Commerce",
      description: "Shop from verified sellers across categories.",
      images: ["/og-default.png"],
    },
    verification: {
      google: "google-site-verification-code",
    },
  };
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        <JsonLd data={generateOrganizationSchema()} />
        <JsonLd data={generateWebSiteSchema()} />
      </head>
      <body className="min-h-screen bg-background text-foreground">
        {children}
        <MobileTabBar />
      </body>
    </html>
  );
}