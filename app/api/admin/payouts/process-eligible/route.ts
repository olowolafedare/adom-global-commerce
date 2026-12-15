import { NextRequest, NextResponse } from "next/server";
import { query, transaction } from "@/lib/db";

const CRON_SECRET = process.env.CRON_SECRET;

export async function POST(req: NextRequest) {
  const authHeader = req.headers.get("authorization");
  if (!CRON_SECRET || authHeader !== `Bearer ${CRON_SECRET}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const eligiblePayouts = await query<{
      seller_id: string;
      seller_order_id: string;
      total_entitlement: string;
      currency: string;
    }>(
      `with entitlements as (
         select le.seller_id, le.seller_order_id, le.currency,
                sum(le.amount_minor)::text as total_entitlement
         from seller_ledger_entries le
         where le.entry_type = 'entitlement_confirmed'
           and not exists (
             select 1 from seller_ledger_entries le2
             where le2.seller_order_id = le.seller_order_id
               and le2.entry_type = 'reversal'
           )
         group by le.seller_id, le.seller_order_id, le.currency
       ),
       blocked as (
         select distinct so.id as seller_order_id
         from seller_orders so
         left join disputes d on d.seller_order_id = so.id
         left join refunds r on r.payment_id in (
           select payment_id from seller_orders where id = so.id
         )
         where so.status in ('delivered', 'completed')
           and (d.status in ('open', 'under_review') or r.status in ('requested', 'approved'))
       )
       select e.seller_id, e.seller_order_id, e.total_entitlement, e.currency
       from entitlements e
       left join blocked b on b.seller_order_id = e.seller_order_id
       where b.seller_order_id is null
         and e.seller_id in (
           select id from seller_profiles
           where payouts_restricted = false
             and bank_account_verified = true
         )`,
      []
    );

    let created = 0;
    let skipped = 0;

    for (const ep of eligiblePayouts) {
      const existing = await query<{ id: string }>(
        `select id from seller_payouts where seller_order_id = $1 and status != 'failed'`,
        [ep.seller_order_id]
      );

      if (existing.length > 0) {
        skipped++;
        continue;
      }

      await transaction(async (tx) => {
        const payoutResult = await tx.query<{ id: string }>(
          `insert into seller_payouts (seller_id, seller_order_id, amount, currency, status, requested_by, requested_at, created_at)
           values ($1, $2, $3::numeric, $4, 'requested', 'system', now(), now())
           returning id`,
          [ep.seller_id, ep.seller_order_id, ep.total_entitlement, ep.currency]
        );

        await tx.query(
          `insert into payout_events (payout_id, event_type, payload, created_at)
           values ($1, 'created', $2, now())`,
          [payoutResult[0].id, JSON.stringify({ source: 'cron', eligibleAmount: ep.total_entitlement })]
        );

        await tx.query(
          `update seller_orders set payout_requested = true where id = $1`,
          [ep.seller_order_id]
        );
      });

      created++;
    }

    return NextResponse.json({ success: true, created, skipped, total: eligiblePayouts.length });
  } catch (error) {
    console.error("[payout-eligibility-cron] Error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}