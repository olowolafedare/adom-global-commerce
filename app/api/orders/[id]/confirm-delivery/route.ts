import { NextRequest, NextResponse } from "next/server";
import { requireUser } from "@/lib/auth";
import { query, transaction } from "@/lib/db";
import { buildEntitlementConfirmedEntry } from "@/lib/marketplace/ledger";

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: orderId } = await params;
    const user = await requireUser(`/account/orders/${orderId}`);

    const order = await query<{
      id: string;
      customer_id: string;
      status: string;
    }>(
      `select id, customer_id, status from orders where id = $1`,
      [orderId]
    );

    if (!order.length) {
      return NextResponse.json({ error: "Order not found" }, { status: 404 });
    }

    if (order[0].customer_id !== user.id) {
      return NextResponse.json({ error: "Not authorized" }, { status: 403 });
    }

    if (order[0].status !== "delivered") {
      return NextResponse.json({ error: "Order not yet delivered" }, { status: 400 });
    }

    const sellerOrders = await query<{
      id: string;
      seller_id: string;
      commission_amount: number;
      currency: string;
      payment_id: string;
    }>(
      `select id, seller_id, commission_amount, currency, payment_id
       from seller_orders where order_id = $1 and status = 'delivered'`,
      [orderId]
    );

    if (!sellerOrders.length) {
      return NextResponse.json({ error: "No delivered seller orders to confirm" }, { status: 400 });
    }

    await transaction(async (tx) => {
      for (const so of sellerOrders) {
        const existingConfirmation = await tx.query<{ id: string }>(
          `select id from delivery_confirmations where seller_order_id = $1 and confirmed_by = $2`,
          [so.id, user.id]
        );

        if (existingConfirmation.length > 0) {
          continue;
        }

        await tx.query(
          `insert into delivery_confirmations (seller_order_id, confirmed_by, confirmed_at, is_customer_confirmation)
           values ($1, $2, now(), true)`,
          [so.id, user.id]
        );

        const entitlementEntry = buildEntitlementConfirmedEntry({
          sellerOrderId: so.id,
          sellerId: so.seller_id,
          amountMinor: Math.round(so.commission_amount * 100),
          currency: so.currency,
          paymentId: so.payment_id,
          idempotencyKey: `entitlement-${so.id}-customer-${user.id}`,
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

      const allConfirmed = await tx.query<{ count: string }>(
        `select count(*)::text as count
         from seller_orders so
         left join delivery_confirmations dc on dc.seller_order_id = so.id and dc.is_customer_confirmation = true
         where so.order_id = $1 and so.status = 'delivered' and dc.id is not null`,
        [orderId]
      );

      const pendingCount = await tx.query<{ count: string }>(
        `select count(*)::text as count
         from seller_orders so
         left join delivery_confirmations dc on dc.seller_order_id = so.id and dc.is_customer_confirmation = true
         where so.order_id = $1 and so.status = 'delivered' and dc.id is null`,
        [orderId]
      );

      if (Number(pendingCount[0]?.count ?? 0) === 0) {
        await tx.query(
          `update orders set status = 'completed', completed_at = now() where id = $1`,
          [orderId]
        );
      }
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("[customer-confirm-delivery] Error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}