import { NextRequest, NextResponse } from "next/server";
import { requireUser } from "@/lib/auth";
import { query, transaction } from "@/lib/db";
import { buildEntitlementConfirmedEntry } from "@/lib/marketplace/ledger";

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: sellerOrderId } = await params;
    const user = await requireUser(`/seller/orders/${sellerOrderId}`);

    const sellerOrder = await query<{
      id: string;
      seller_id: string;
      order_id: string;
      commission_amount: number;
      currency: string;
      status: string;
    }>(
      `select id, seller_id, order_id, commission_amount, currency, status
       from seller_orders where id = $1`,
      [sellerOrderId]
    );

    if (!sellerOrder.length) {
      return NextResponse.json({ error: "Seller order not found" }, { status: 404 });
    }

    const so = sellerOrder[0];

    const membership = await query<{ is_active: boolean }>(
      `select is_active from seller_members where user_id = $1 and seller_id = $2 limit 1`,
      [user.id, so.seller_id]
    );

    if (!membership.length || !membership[0].is_active) {
      return NextResponse.json({ error: "Not authorized for this seller" }, { status: 403 });
    }

    if (so.status === "delivered" || so.status === "delivery_confirmed") {
      return NextResponse.json({ error: "Delivery already confirmed" }, { status: 400 });
    }

    const { trackingNumber, carrier, notes } = await req.json();

    await transaction(async (tx) => {
      await tx.query(
        `update seller_orders set status = 'delivered', delivered_at = now(), tracking_number = $2, carrier = $3, delivery_notes = $4
         where id = $1`,
        [sellerOrderId, trackingNumber, carrier, notes]
      );

      await tx.query(
        `insert into delivery_confirmations (seller_order_id, confirmed_by, tracking_number, carrier, notes, confirmed_at)
         values ($1, $2, $3, $4, $5, now())`,
        [sellerOrderId, user.id, trackingNumber, carrier, notes]
      );

      await tx.query(
        `update orders o
         set status = 'delivered'
         where id = $1
           and not exists (
             select 1 from seller_orders so2
             where so2.order_id = o.id and so2.status not in ('delivered', 'cancelled')
           )`,
        [so.order_id]
      );
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("[seller-delivery-confirm] Error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}