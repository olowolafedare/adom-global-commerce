import { getCloudflareContext } from "@opennextjs/cloudflare";


export function cloudflareEnv(): Record<string, unknown> {
  try {
    return (getCloudflareContext().env ?? {}) as Record<string, unknown>;
  } catch {
    return {};
  }
}

export function serverEnv(): Record<string, unknown> {
  return { ...process.env, ...cloudflareEnv() };
}
