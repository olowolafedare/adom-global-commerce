import { NextRequest, NextResponse } from "next/server";
import { query, transaction } from "@/lib/db";
import { buildEntitlementConfirmedEntry, buildReversalEntry } from "@/lib/marketplace/ledger";

const WEBHOOK_SECRET = process.env.PAYMENT_WEBHOOK_SECRET;

interface PaymentWebhookPayload {
  event: string;
  data: {
    reference: string;
    status: "success" | "failed" | "pending" | "cancelled" | "reversed";
    amount: number;
    currency: string;
    customer: {
      email: string;
      name: string;
    };
    metadata?: {
      orderId?: string;
      sellerOrderIds?: string[];
    };
  };
}

async function verifySignature(req: NextRequest): Promise<boolean> {
  if (!WEBHOOK_SECRET || WEBHOOK_SECRET === "Pending") {
    console.warn("[payment-webhook] PAYMENT_WEBHOOK_SECRET not configured - skipping signature verification");
    return true;
  }

  const signature = req.headers.get("x-paystack-signature") ||
                    req.headers.get("x-flutterwave-signature") ||
                    req.headers.get("stripe-signature");

  if (!signature) {
    console.warn("[payment-webhook] Missing signature header");
    return false;
  }

  const body = await req.text();
  const crypto = await import("crypto");
  const expected = crypto.createHmac("sha512", WEBHOOK_SECRET).update(body).digest("hex");

  return crypto.timingSafeEqual(Buffer.from(signature), Buffer.from(expected));
}

async function handlePaymentSuccess(payload: PaymentWebhookPayload) {
  const { reference, amount, currency, metadata } = payload.data;
  const orderId = metadata?.orderId;

  if (!orderId) {
    console.warn("[payment-webhook] No orderId in metadata", { reference });
    return;
  }

  await transaction(async (tx) => {
    const paymentResult = await tx.query<{
      id: string;
      order_id: string;
      amount: number;
      status: string;
    }>(
      `select id, order_id, amount, status from payments where provider_reference = $1 limit 1`,
      [reference]
    );

    let paymentId: string;
    if (paymentResult.length > 0) {
      paymentId = paymentResult[0].id;
      await tx.query(
        `update payments set status = 'completed', updated_at = now() where id = $1`,
        [paymentId]
      );
    } else {
      const insertResult = await tx.query<{ id: string }>(
        `insert into payments (order_id, provider, provider_reference, amount, currency, status, created_at, updated_at)
         values ($1, $2, $3, $4, $5, 'completed', now(), now())
         returning id`,
        [orderId, "unknown", reference, amount, currency]
      );
      paymentId = insertResult[0].id;
    }

    await tx.query(
      `insert into payment_events (payment_id, event_type, payload, received_at)
       values ($1, $2, $3, now())`,
      [paymentId, "payment_completed", JSON.stringify(payload)]
    );

    await tx.query(
      `update orders set status = 'confirmed', confirmed_at = now() where id = $1 and status != 'confirmed'`,
      [orderId]
    );

    const sellerOrdersResult = await tx.query<{ id: string; seller_id: string; commission_amount: number; currency: string }>(
      `select id, seller_id, commission_amount, currency from seller_orders where order_id = $1`,
      [orderId]
    );

    for (const so of sellerOrdersResult) {
      const entitlementEntry = buildEntitlementConfirmedEntry({
        sellerOrderId: so.id,
        sellerId: so.seller_id,
        amountMinor: Math.round(so.commission_amount * 100),
        currency: so.currency,
        paymentId,
        idempotencyKey: `entitlement-${so.id}-${paymentId}`,
      });

      await tx.query(
        `insert into seller_ledger_entries (seller_id, seller_order_id, order_id, payment_id, entry_type, direction, amount_minor, currency, description, idempotency_key, created_at)
         values ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, now())
         on conflict (idempotency_key) do nothing`,
        [
          entitlementEntry.sellerId,
          entitlementEntry.sellerOrderId,
          entitlementEntry.orderId,
          entitlementEntry.paymentId,
          entitlementEntry.entryType,
          entitlementEntry.direction,
          entitlementEntry.amountMinor,
          entitlementEntry.currency,
          entitlementEntry.description,
          entitlementEntry.idempotencyKey,
        ]
      );
    }
  });
}

async function handlePaymentFailed(payload: PaymentWebhookPayload) {
  const { reference, metadata } = payload.data;
  const orderId = metadata?.orderId;

  if (!orderId) return;

  await transaction(async (tx) => {
    const paymentResult = await tx.query<{ id: string }>(
      `select id from payments where provider_reference = $1 limit 1`,
      [reference]
    );

    if (paymentResult.length > 0) {
      await tx.query(
        `update payments set status = 'failed', updated_at = now() where id = $1`,
        [paymentResult[0].id]
      );
    }

    await tx.query(
      `update orders set status = 'payment_failed', updated_at = now() where id = $1 and status not in ('confirmed', 'shipped', 'delivered')`,
      [orderId]
    );
  });
}

async function handlePaymentReversed(payload: PaymentWebhookPayload) {
  const { reference, metadata } = payload.data;
  const orderId = metadata?.orderId;

  if (!orderId) return;

  await transaction(async (tx) => {
    const paymentResult = await tx.query<{ id: string }>(
      `select id from payments where provider_reference = $1 limit 1`,
      [reference]
    );

    if (paymentResult.length > 0) {
      await tx.query(
        `update payments set status = 'reversed', updated_at = now() where id = $1`,
        [paymentResult[0].id]
      );
    }

    const sellerOrdersResult = await tx.query<{ id: string; seller_id: string; commission_amount: number; currency: string }>(
      `select id, seller_id, commission_amount, currency from seller_orders where order_id = $1`,
      [orderId]
    );

    for (const so of sellerOrdersResult) {
      const reversalEntry = buildReversalEntry({
        sellerOrderId: so.id,
        sellerId: so.seller_id,
        amountMinor: Math.round(so.commission_amount * 100),
        currency: so.currency,
        paymentId: paymentResult[0]?.id,
        reason: "payment_reversed",
        idempotencyKey: `reversal-${so.id}-${reference}`,
      });

      await tx.query(
        `insert into seller_ledger_entries (seller_id, seller_order_id, order_id, payment_id, entry_type, direction, amount_minor, currency, description, idempotency_key, created_at)
         values ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, now())
         on conflict (idempotency_key) do nothing`,
        [
          reversalEntry.sellerId,
          reversalEntry.sellerOrderId,
          reversalEntry.orderId,
          reversalEntry.paymentId,
          reversalEntry.entryType,
          reversalEntry.direction,
          reversalEntry.amountMinor,
          reversalEntry.currency,
          reversalEntry.description,
          reversalEntry.idempotencyKey,
        ]
      );
    }

    await tx.query(
      `update orders set status = 'refunded', updated_at = now() where id = $1`,
      [orderId]
    );
  });
}

export async function POST(req: NextRequest) {
  const startTime = Date.now();

  try {
    const verified = await verifySignature(req);
    if (!verified) {
      return NextResponse.json({ error: "Invalid signature" }, { status: 401 });
    }

    const payload: PaymentWebhookPayload = await req.json();

    switch (payload.event) {
      case "charge.success":
      case "payment.completed":
      case "checkout.completed":
        await handlePaymentSuccess(payload);
        break;
      case "charge.failed":
      case "payment.failed":
        await handlePaymentFailed(payload);
        break;
      case "charge.reversed":
      case "payment.reversed":
      case "refund.processed":
        await handlePaymentReversed(payload);
        break;
      default:
        console.log("[payment-webhook] Unhandled event type:", payload.event);
    }

    console.log(`[payment-webhook] Processed ${payload.event} in ${Date.now() - startTime}ms`);
    return NextResponse.json({ received: true });
  } catch (error) {
    console.error("[payment-webhook] Error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}