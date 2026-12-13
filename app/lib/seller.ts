import { query } from "./db";

export async function getSellerProfile(sellerId: string) {
  const rows = await query<{
    id: string;
    seller_type: string;
    legal_name: string | null;
    store_name: string;
    store_description: string | null;
    contact_email: string | null;
    contact_phone: string | null;
    business_registration_number: string | null;
    authorized_representative: string | null;
    address_line1: string | null;
    city: string | null;
    state_region: string | null;
    country: string;
    status: string;
    payouts_restricted: boolean;
    payout_beneficiary_name: string | null;
    payout_account_number: string | null;
    payout_bank_name: string | null;
    terms_accepted_at: string | null;
    created_at: string;
    updated_at: string;
  }>(
    `select id, seller_type, legal_name, store_name, store_description,
            contact_email, contact_phone, business_registration_number, authorized_representative,
            address_line1, city, state_region, country, status, payouts_restricted,
            payout_beneficiary_name, payout_account_number, payout_bank_name,
            terms_accepted_at, created_at, updated_at
       from seller_profiles
      where id = $1 limit 1`,
    [sellerId],
  );
  return rows[0] ?? null;
}

export async function getSellerDashboardStats(sellerId: string) {
  const [products, orders, earnings, recentProducts, recentOrders] = await Promise.all([
    query<{ count: string }>(
      `select count(*)::text as count from products where seller_id = $1`,
      [sellerId],
    ),
    query<{ count: string }>(
      `select count(*)::text as count from seller_orders so
         join orders o on o.id = so.order_id
        where so.seller_id = $1`,
      [sellerId],
    ),
    query<{
      total_gross: string;
      total_commission: string;
      delivered_earnings: string;
    }>(
      `select
         coalesce(sum(entitlement_amount),0)::numeric(12,2) as total_gross,
         coalesce(sum(commission_amount),0)::numeric(12,2) as total_commission,
         coalesce(sum(case when so.customer_confirmed_at is not null then entitlement_amount else 0 end),0)::numeric(12,2) as delivered_earnings
       from seller_orders so where so.seller_id = $1`,
      [sellerId],
    ),
    query<{
      id: string;
      name: string;
      status: string;
      price: number;
      image: string | null;
      created_at: string;
    }>(
      `select p.id, p.name, p.status, v.price,
              (select url from product_images where product_id = p.id order by position asc limit 1) as image,
              p.created_at
         from products p
         left join lateral (select price from product_variants where product_id = p.id order by is_default desc, created_at asc limit 1) v on true
        where p.seller_id = $1
        order by p.created_at desc limit 5`,
      [sellerId],
    ),
    query<{
      id: string;
      status: string;
      entitlement_amount: number;
      order_ref: string;
      created_at: string;
    }>(
      `select so.id, so.status, so.entitlement_amount, o.ref as order_ref, o.created_at
         from seller_orders so
         join orders o on o.id = so.order_id
        where so.seller_id = $1
        order by o.created_at desc limit 5`,
      [sellerId],
    ),
  ]);

  return {
    products: Number(products[0]?.count ?? 0),
    orders: Number(orders[0]?.count ?? 0),
    totalGross: earnings[0]?.total_gross ?? "0.00",
    totalCommission: earnings[0]?.total_commission ?? "0.00",
    deliveredEarnings: earnings[0]?.delivered_earnings ?? "0.00",
    recentProducts,
    recentOrders,
  };
}

export async function getSellerProducts(sellerId: string, page = 1, limit = 20, status?: string) {
  const offset = (page - 1) * limit;
  const where = ["p.seller_id = $1"];
  const values = [sellerId];
  let idx = 2;

  if (status) {
    where.push(`p.status = $${idx++}`);
    values.push(status);
  }

  const [rows, countRows] = await Promise.all([
    query<{
      id: string;
      category_slug: string;
      name: string;
      status: string;
      price: number;
      old_price: number | null;
      image: string | null;
      stock: number;
      rating: number;
      reviews: number;
      created_at: string;
      review_count: number;
    }>(
      `select p.id, p.category_slug, p.name, p.status, v.price as price, p.old_price,
              (select url from product_images where product_id = p.id order by position asc limit 1) as image,
              (select coalesce(sum(i.quantity),0) from inventory i
                 join product_variants pv on pv.id = i.variant_id
                where pv.product_id = p.id) as stock,
              p.rating, p.reviews, p.created_at,
              (select count(*) from product_reviews where product_id = p.id) as review_count
         from products p
         left join lateral (select price from product_variants where product_id = p.id order by is_default desc, created_at asc limit 1) v on true
        where ${where.join(" and ")}
        order by p.created_at desc
        limit $${idx} offset $${idx + 1}`,
      [...values, limit, offset],
    ),
    query<{ count: string }>(
      `select count(*)::text as count from products p where ${where.join(" and ")}`,
      values,
    ),
  ]);

  return {
    products: rows,
    total: Number(countRows[0]?.count ?? 0),
    page,
    totalPages: Math.ceil(Number(countRows[0]?.count ?? 0) / limit),
  };
}

export async function getSellerOrders(sellerId: string, page = 1, limit = 20, status?: string) {
  const offset = (page - 1) * limit;
  const where = ["so.seller_id = $1"];
  const values = [sellerId];
  let idx = 2;

  if (status) {
    where.push(`so.status = $${idx++}`);
    values.push(status);
  }

  const [rows, countRows] = await Promise.all([
    query<{
      id: string;
      status: string;
      subtotal: number;
      delivery_fee: number;
      commission_amount: number;
      entitlement_amount: number;
      courier_name: string | null;
      tracking_reference: string | null;
      dispatched_at: string | null;
      delivered_at: string | null;
      customer_confirmed_at: string | null;
      order_ref: string;
      order_created: string;
      address: string;
      city: string;
    }>(
      `select so.id, so.status, so.subtotal, so.delivery_fee, so.commission_amount, so.entitlement_amount,
              so.courier_name, so.tracking_reference, so.dispatched_at, so.delivered_at, so.customer_confirmed_at,
              o.ref as order_ref, o.created_at as order_created, o.address, o.city
         from seller_orders so
         join orders o on o.id = so.order_id
        where ${where.join(" and ")}
        order by o.created_at desc
        limit $${idx} offset $${idx + 1}`,
      [...values, limit, offset],
    ),
    query<{ count: string }>(
      `select count(*)::text as count from seller_orders so join orders o on o.id = so.order_id where ${where.join(" and ")}`,
      values,
    ),
  ]);

  return {
    orders: rows,
    total: Number(countRows[0]?.count ?? 0),
    page,
    totalPages: Math.ceil(Number(countRows[0]?.count ?? 0) / limit),
  };
}

export async function getSellerOrderDetail(sellerId: string, orderId: string) {
  const rows = await query<{
    id: string;
    status: string;
    subtotal: number;
    delivery_fee: number;
    commission_amount: number;
    entitlement_amount: number;
    courier_name: string | null;
    tracking_reference: string | null;
    dispatched_at: string | null;
    delivered_at: string | null;
    customer_confirmed_at: string | null;
    order_ref: string;
    address: string;
    city: string;
    phone: string | null;
    currency: string;
    order_created: string;
    parent_subtotal: number;
    parent_delivery_fee: number;
    parent_total: number;
    items: {
      id: string;
      product_name: string;
      quantity: number;
      unit_price: number;
      line_total: number;
    }[];
  }>(
    `select so.*, o.ref as order_ref, o.address, o.city, o.phone, o.currency, o.created_at as order_created,
            o.subtotal as parent_subtotal, o.delivery_fee as parent_delivery_fee, o.total as parent_total,
            (select jsonb_agg(jsonb_build_object('id', oi.id, 'product_name', oi.product_name, 'quantity', oi.quantity, 'unit_price', oi.unit_price, 'line_total', oi.line_total))
               from order_items oi where oi.order_id = o.id) as items
       from seller_orders so
       join orders o on o.id = so.order_id
      where so.id = $1 and so.seller_id = $2 limit 1`,
    [orderId, sellerId],
  );
  return rows[0] ?? null;
}

export async function getSellerEarnings(sellerId: string) {
  const [totals, pending, available, recentPayouts] = await Promise.all([
    query<{
      total_gross: string;
      total_commission: string;
      delivered_earnings: string;
    }>(
      `select
         coalesce(sum(entitlement_amount),0)::numeric(12,2) as total_gross,
         coalesce(sum(commission_amount),0)::numeric(12,2) as total_commission,
         coalesce(sum(case when so.customer_confirmed_at is not null then entitlement_amount else 0 end),0)::numeric(12,2) as delivered_earnings
       from seller_orders so where so.seller_id = $1`,
      [sellerId],
    ),
    query<{ amount: string }>(
      `select coalesce(sum(entitlement_amount),0)::numeric(12,2) as amount
         from seller_orders so
        where so.seller_id = $1 and so.customer_confirmed_at is null and so.status not in ('cancelled','returned')`,
      [sellerId],
    ),
    query<{ amount: string }>(
      `select coalesce(sum(entitlement_amount),0)::numeric(12,2) as amount
         from seller_orders so
        where so.seller_id = $1 and so.customer_confirmed_at is not null and so.status not in ('cancelled','returned')`,
      [sellerId],
    ),
    query<{
      id: string;
      amount: number;
      currency: string;
      status: string;
      requested_at: string;
      processed_at: string | null;
      created_at: string;
    }>(
      `select id, amount, currency, status, requested_at, processed_at, created_at
         from seller_payouts where seller_id = $1 order by created_at desc limit 20`,
      [sellerId],
    ),
  ]);

  return {
    totalGross: totals[0]?.total_gross ?? "0.00",
    totalCommission: totals[0]?.total_commission ?? "0.00",
    deliveredEarnings: totals[0]?.delivered_earnings ?? "0.00",
    pending: pending[0]?.amount ?? "0.00",
    available: available[0]?.amount ?? "0.00",
    recentPayouts,
  };
}

export async function getSellerPayouts(sellerId: string) {
  const rows = await query<{
    id: string;
    amount: number;
    currency: string;
    status: string;
    requested_at: string;
    processed_at: string | null;
    created_at: string;
    events: {
      id: string;
      payout_id: string;
      type: string;
      metadata: string;
      created_at: string;
    }[];
  }>(
    `select sp.*, jsonb_agg(pe.*) filter (where pe.id is not null) as events
       from seller_payouts sp
       left join payout_events pe on pe.payout_id = sp.id
      where sp.seller_id = $1
      group by sp.id
      order by sp.created_at desc`,
    [sellerId],
  );
  return rows;
}

export async function getSellerDocuments(sellerId: string) {
  const rows = await query<{
    id: string;
    kind: string;
    content_type: string;
    size_bytes: number;
    status: string;
    created_at: string;
  }>(
    `select id, kind, content_type, size_bytes, status, created_at
       from seller_documents where seller_id = $1 order by created_at desc`,
    [sellerId],
  );
  return rows;
}

export async function listCategories() {
  const rows = await query<{ slug: string; name: string }>(
    `select slug, name from categories order by name`,
  );
  return rows;
}