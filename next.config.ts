import { initOpenNextCloudflareForDev } from "@opennextjs/cloudflare";

if (process.env.NODE_ENV === "development") {
  try {
    initOpenNextCloudflareForDev();
  } catch {
    // Local dev without a Cloudflare platform proxy: env falls back to .env.
  }
}

export default {
  reactStrictMode: true,
  turbopack: {
    resolveAlias: {
      fs: false,
      net: false,
      tls: false,
      dns: false,
      child_process: false,
      "pg-native": false,
    },
  },
};
