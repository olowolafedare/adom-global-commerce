import { cloudflareEnv } from "./env";

const FALLBACK_SITE_ORIGIN = "https://adom-global-commerce.xedruo.com";

export function siteOrigin(): string {
  const configured =
    (cloudflareEnv().ADOM_APP_ORIGIN as string | undefined) ||
    process.env.ADOM_APP_ORIGIN ||
    process.env.NEXT_PUBLIC_SITE_URL;
  try {
    return new URL(configured ?? FALLBACK_SITE_ORIGIN).origin;
  } catch {
    return FALLBACK_SITE_ORIGIN;
  }
}
