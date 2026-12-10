import { initOpenNextCloudflareForDev } from "@opennextjs/cloudflare";

// Enables `getCloudflareContext()` during `next dev`. Skipped in production
// builds (OpenNext provides bindings at runtime on Workers) and skipped
// locally when Hyperdrive emulation is not configured — serverEnv() then
// falls back to process.env, which is how local development runs.
if (process.env.NODE_ENV === "development") {
  try {
    initOpenNextCloudflareForDev();
  } catch {
    // Local dev without a Cloudflare platform proxy: env falls back to .env.
  }
}

export default {
  reactStrictMode: true,
};
