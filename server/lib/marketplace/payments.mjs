/**
 * Payment provider structure (directive Part 12).
 *
 * No payment provider is configured in this codebase today (only a
 * PAYMENT_WEBHOOK_SECRET placeholder existed). This module detects real
 * configuration from the environment and reports it honestly: callers must
 * surface "not configured" instead of fabricating a successful charge.
 *
 * To enable a provider: set PAYMENT_PROVIDER plus that provider's secret key
 * env vars, then implement its charge/verify/webhook calls in this module.
 * The webhook handler in api/payments verifies signatures before any state
 * change and is idempotent on provider event references.
 */

const PROVIDERS = {
  paystack: { secretEnv: ["PAYSTACK_SECRET_KEY"], webhookSecretEnv: ["PAYSTACK_WEBHOOK_SECRET", "PAYMENT_WEBHOOK_SECRET"] },
  flutterwave: { secretEnv: ["FLUTTERWAVE_SECRET_KEY"], webhookSecretEnv: ["FLUTTERWAVE_WEBHOOK_SECRET", "PAYMENT_WEBHOOK_SECRET"] },
  stripe: { secretEnv: ["STRIPE_SECRET_KEY"], webhookSecretEnv: ["STRIPE_WEBHOOK_SECRET"] },
  moniepoint: { secretEnv: ["MONIEPOINT_API_KEY"], webhookSecretEnv: ["MONIEPOINT_WEBHOOK_SECRET", "PAYMENT_WEBHOOK_SECRET"] },
  kuda: { secretEnv: ["KUDA_API_KEY"], webhookSecretEnv: ["KUDA_WEBHOOK_SECRET", "PAYMENT_WEBHOOK_SECRET"] },
};

function present(env, name) {
  const value = env?.[name];
  return typeof value === "string" && value.trim().length > 0 && value.trim() !== "Pending";
}

export function getPaymentConfig(env = {}) {
  const provider = String(env.PAYMENT_PROVIDER ?? "").trim().toLowerCase() || null;
  const spec = provider ? PROVIDERS[provider] : null;
  const hasSecret = spec ? spec.secretEnv.some((name) => present(env, name)) : false;
  const hasWebhookSecret = spec ? spec.webhookSecretEnv.some((name) => present(env, name)) : false;
  return {
    provider,
    supported: Boolean(spec),
    configured: Boolean(spec && hasSecret),
    webhookConfigured: Boolean(spec && hasSecret && hasWebhookSecret),
  };
}
