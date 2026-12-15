import { query } from "../lib/db";

export async function getAdminOverview() {
  const [stats, recentOrders] = await Promise.all([
    query<{
      revenue: string;
      order_count: string;
      open_orders: string;
      customer_count: string;
      product_count: string;
      live_product_count: string;
    }>(
      `select
         (select coalesce(sum(total), 0) from orders where status <> 'cancelled') as revenue,
         (select count(*) from orders) as order_count,
         (select count(*) from orders where status in ('placed', 'confirmed', 'packed')) as open_orders,
         (select count(*) from customers) as customer_count,
         (select count(*) from products) as product_count,
         (select count(*) from products where status in ('active', 'approved')) as live_product_count`,
    ),
    query<{
      id: string;
      ref: string;
      status: string;
      total: number;
      currency: string;
      created_at: string;
      address: string;
      city: string;
      phone: string | null;
      customer_name: string | null;
      customer_email: string | null;
      item_count: number;
    }>(
      `select o.id, o.ref, o.status, o.total, o.currency, o.created_at,
              o.address, o.city, o.phone,
              c.name as customer_name, c.email as customer_email,
              (select coalesce(sum(oi.quantity), 0) from order_items oi where oi.order_id = o.id) as item_count
         from orders o
         join customers c on c.id = o.customer_id
        order by o.created_at desc limit 6`,
    ),
  ]);

  return {
    stats: {
      revenue: Number(stats[0]?.revenue ?? 0),
      orders: Number(stats[0]?.order_count ?? 0),
      openOrders: Number(stats[0]?.open_orders ?? 0),
      customers: Number(stats[0]?.customer_count ?? 0),
      products: Number(stats[0]?.product_count ?? 0),
      liveProducts: Number(stats[0]?.live_product_count ?? 0),
    },
    recentOrders: recentOrders.map((row) => ({
      id: row.id,
      reference: row.ref,
      status: row.status,
      total: Number(row.total),
      currency: row.currency,
      createdAt: row.created_at,
      address: row.address,
      city: row.city,
      phone: row.phone ?? null,
      itemCount: Number(row.item_count ?? 0),
      customer: {
        name: row.customer_name ?? null,
        email: row.customer_email ?? null,
      },
    })),
  };
}

export async function getAdminOrders(searchParams: { status?: string; q?: string; page?: string }) {
  const status = searchParams.status && ["placed", "confirmed", "packed", "shipped", "delivered", "cancelled"].includes(searchParams.status)
    ? searchParams.status
    : "all";
  const searchQuery = searchParams.q ?? "";
  const pattern = searchQuery ? `%${searchQuery}%` : "";
  const page = Math.max(1, parseInt(searchParams.page ?? "1", 10));
  const limit = 20;
  const offset = (page - 1) * limit;

  const where = ["($1 = 'all' or o.status = $1)", "($2 = '' or o.ref ilike $3 or c.name ilike $3 or c.email ilike $3)"];
  const values = [status, searchQuery, pattern];
  let idx = 4;

  const [rows, countRows] = await Promise.all([
    query<{
      id: string;
      ref: string;
      status: string;
      total: number;
      currency: string;
      created_at: string;
      address: string;
      city: string;
      phone: string | null;
      customer_name: string | null;
      customer_email: string | null;
      item_count: number;
    }>(
      `select o.id, o.ref, o.status, o.total, o.currency, o.created_at,
              o.address, o.city, o.phone,
              c.name as customer_name, c.email as customer_email,
              (select coalesce(sum(oi.quantity), 0) from order_items oi where oi.order_id = o.id) as item_count
         from orders o
         join customers c on c.id = o.customer_id
        where ${where.join(" and ")}
        order by o.created_at desc
        limit $${idx} offset $${idx + 1}`,
      [...values, limit, offset],
    ),
    query<{ count: string }>(
      `select count(*)::text as count
         from orders o
         join customers c on c.id = o.customer_id
        where ${where.join(" and ")}`,
      values,
    ),
  ]);

  return {
    orders: rows.map((row) => ({
      id: row.id,
      reference: row.ref,
      status: row.status,
      total: Number(row.total),
      currency: row.currency,
      createdAt: row.created_at,
      address: row.address,
      city: row.city,
      phone: row.phone ?? null,
      itemCount: Number(row.item_count ?? 0),
      customer: {
        name: row.customer_name ?? null,
        email: row.customer_email ?? null,
      },
    })),
    total: Number(countRows[0]?.count ?? 0),
    page,
    totalPages: Math.ceil(Number(countRows[0]?.count ?? 0) / limit),
  };
}

export async function getAdminProducts(searchParams: { status?: string; q?: string; page?: string }) {
  const status = searchParams.status && ["active", "approved", "draft", "pending_review", "rejected", "suspended", "archived"].includes(searchParams.status)
    ? searchParams.status
    : "all";
  const searchQuery = searchParams.q ?? "";
  const pattern = searchQuery ? `%${searchQuery}%` : "";
  const page = Math.max(1, parseInt(searchParams.page ?? "1", 10));
  const limit = 20;
  const offset = (page - 1) * limit;

  const where = ["($1 = '' or p.name ilike $2 or p.seller ilike $2 or p.category_slug ilike $2)", "($3 = 'all' or p.status = $3)"];
  const values = [searchQuery, pattern, status];

  const [rows, countRows] = await Promise.all([
    query<{
      id: string;
      name: string;
      category: string;
      seller: string;
      status: string;
      express: boolean;
      rating: number;
      reviews: number;
      price: number;
      old_price: number | null;
      image: string | null;
      stock: number;
      created_at: string;
    }>(
      `select p.id, p.name, p.category_slug as category, p.seller, p.status, p.express,
              p.rating, p.reviews, v.price, v.compare_at_price as old_price,
              (select url from product_images where product_id = p.id order by position asc limit 1) as image,
              (select i.quantity from inventory i
                 join product_variants pv on pv.id = i.variant_id
                where pv.product_id = p.id
                order by pv.is_default desc, pv.created_at asc limit 1) as stock,
              p.created_at
         from products p
         left join lateral (
           select price, compare_at_price
             from product_variants
            where product_id = p.id
            order by is_default desc, created_at asc
            limit 1
         ) v on true
        where ${where.join(" and ")}
        order by p.created_at desc
        limit $4 offset $5`,
      [...values, limit, offset],
    ),
    query<{ count: string }>(
      `select count(*)::text as count
         from products p
        where ${where.join(" and ")}`,
      values,
    ),
  ]);

  return {
    products: rows.map((row) => ({
      id: row.id,
      name: row.name,
      category: row.category,
      seller: row.seller,
      status: row.status,
      express: Boolean(row.express),
      rating: Number(row.rating ?? 0),
      reviews: Number(row.reviews ?? 0),
      price: Number(row.price ?? 0),
      oldPrice: row.old_price === null || row.old_price === undefined ? null : Number(row.old_price),
      image: row.image ?? null,
      stock: Number(row.stock ?? 0),
      createdAt: row.created_at,
    })),
    total: Number(countRows[0]?.count ?? 0),
    page,
    totalPages: Math.ceil(Number(countRows[0]?.count ?? 0) / limit),
  };
}

export async function getAdminSellers(searchParams: { q?: string; page?: string }) {
  const searchQuery = searchParams.q ?? "";
  const pattern = searchQuery ? `%${searchQuery}%` : "";
  const page = Math.max(1, parseInt(searchParams.page ?? "1", 10));
  const limit = 20;
  const offset = (page - 1) * limit;

  const where = ["($1 = '' or store_name ilike $2 or legal_name ilike $2 or contact_email ilike $2)"];
  const values = [searchQuery, pattern];

  const [rows, countRows] = await Promise.all([
    query<{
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
      terms_accepted_at: string | null;
      created_at: string;
    }>(
      `select id, seller_type, legal_name, store_name, store_description,
              contact_email, contact_phone, business_registration_number, authorized_representative,
              address_line1, city, state_region, country, status, payouts_restricted,
              terms_accepted_at, created_at
         from seller_profiles
        where ${where.join(" and ")}
        order by created_at desc
        limit $3 offset $4`,
      [...values, limit, offset],
    ),
    query<{ count: string }>(
      `select count(*)::text as count from seller_profiles where ${where.join(" and ")}`,
      values,
    ),
  ]);

  return {
    sellers: rows,
    total: Number(countRows[0]?.count ?? 0),
    page,
    totalPages: Math.ceil(Number(countRows[0]?.count ?? 0) / limit),
  };
}

export async function getAdminCustomers(searchParams: { q?: string; page?: string }) {
  const searchQuery = searchParams.q ?? "";
  const pattern = searchQuery ? `%${searchQuery}%` : "";
  const page = Math.max(1, parseInt(searchParams.page ?? "1", 10));
  const limit = 20;
  const offset = (page - 1) * limit;

  const where = ["($1 = '' or name ilike $2 or email ilike $2 or phone ilike $2)"];
  const values = [searchQuery, pattern];

  const [rows, countRows] = await Promise.all([
    query<{
      id: string;
      name: string | null;
      email: string;
      phone: string | null;
      created_at: string;
    }>(
      `select id, name, email, phone, created_at
         from customers
        where ${where.join(" and ")}
        order by created_at desc
        limit $3 offset $4`,
      [...values, limit, offset],
    ),
    query<{ count: string }>(
      `select count(*)::text as count from customers where ${where.join(" and ")}`,
      values,
    ),
  ]);

  return {
    customers: rows,
    total: Number(countRows[0]?.count ?? 0),
    page,
    totalPages: Math.ceil(Number(countRows[0]?.count ?? 0) / limit),
  };
}

export async function getAdminCommissions() {
  const rows = await query<{
    id: string;
    scope: string;
    category_slug: string | null;
    rate_bps: number;
    is_enabled: boolean;
    updated_by: string | null;
    created_at: string;
    updated_at: string;
  }>(
    `select id, scope, category_slug, rate_bps, is_enabled, updated_by, created_at, updated_at
       from platform_commissions order by scope, category_slug`,
  );
  return rows;
}

export async function getAdminPayouts(searchParams: { status?: string; page?: string }) {
  const status = searchParams.status ?? "";
  const page = Math.max(1, parseInt(searchParams.page ?? "1", 10));
  const limit = 20;
  const offset = (page - 1) * limit;

  const where = status ? ["sp.status = $1"] : [];
  const values = status ? [status] : [];

  const [rows, countRows] = await Promise.all([
    query<{
      id: string;
      seller_id: string;
      amount: number;
      currency: string;
      status: string;
      requested_by: string | null;
      processed_at: string | null;
      created_at: string;
      seller_store_name: string;
    }>(
      `select sp.id, sp.seller_id, sp.amount, sp.currency, sp.status, sp.requested_by, sp.processed_at, sp.created_at,
              sps.store_name as seller_store_name
         from seller_payouts sp
         join seller_profiles sps on sps.id = sp.seller_id
        ${where.length ? `where ${where.join(" and ")}` : ""}
        order by sp.created_at desc
        limit $${values.length + 1} offset $${values.length + 2}`,
      [...values, limit, offset],
    ),
    query<{ count: string }>(
      `select count(*)::text as count from seller_payouts sp ${where.length ? `where ${where.join(" and ")}` : ""}`,
      values,
    ),
  ]);

  return {
    payouts: rows,
    total: Number(countRows[0]?.count ?? 0),
    page,
    totalPages: Math.ceil(Number(countRows[0]?.count ?? 0) / limit),
  };
}

export async function getAdminPayments(searchParams: { status?: string; page?: string }) {
  const status = searchParams.status ?? "";
  const page = Math.max(1, parseInt(searchParams.page ?? "1", 10));
  const limit = 20;
  const offset = (page - 1) * limit;

  const where = status ? ["p.status = $1"] : [];
  const values = status ? [status] : [];

  const [rows, countRows] = await Promise.all([
    query<{
      id: string;
      order_id: string;
      order_ref: string | null;
      provider: string;
      transaction_ref: string;
      status: string;
      amount: string;
      currency: string;
      provider_reference: string | null;
      created_at: string;
    }>(
      `select p.id, p.order_id, o.ref as order_ref, p.provider, p.transaction_ref, p.status, p.amount, p.currency, p.provider_reference, p.created_at
         from payments p
         left join orders o on o.id = p.order_id
        ${where.length ? `where ${where.join(" and ")}` : ""}
        order by p.created_at desc
        limit $${values.length + 1} offset $${values.length + 2}`,
      [...values, limit, offset],
    ),
    query<{ count: string }>(
      `select count(*)::text as count from payments p ${where.length ? `where ${where.join(" and ")}` : ""}`,
      values,
    ),
  ]);

  return {
    payments: rows,
    total: Number(countRows[0]?.count ?? 0),
    page,
    totalPages: Math.ceil(Number(countRows[0]?.count ?? 0) / limit),
  };
}

export async function getAdminRefunds(searchParams: { status?: string; page?: string }) {
  const status = searchParams.status ?? "";
  const page = Math.max(1, parseInt(searchParams.page ?? "1", 10));
  const limit = 20;
  const offset = (page - 1) * limit;

  const where = status ? ["r.status = $1"] : [];
  const values = status ? [status] : [];

  const [rows, countRows] = await Promise.all([
    query<{
      id: string;
      payment_id: string;
      refund_ref: string;
      amount: number;
      status: string;
      created_at: string;
    }>(
      `select r.id, r.payment_id, r.refund_ref, r.amount, r.status, r.created_at
         from refunds r
        ${where.length ? `where ${where.join(" and ")}` : ""}
        order by r.created_at desc
        limit $${values.length + 1} offset $${values.length + 2}`,
      [...values, limit, offset],
    ),
    query<{ count: string }>(
      `select count(*)::text as count from refunds r ${where.length ? `where ${where.join(" and ")}` : ""}`,
      values,
    ),
  ]);

  return {
    refunds: rows,
    total: Number(countRows[0]?.count ?? 0),
    page,
    totalPages: Math.ceil(Number(countRows[0]?.count ?? 0) / limit),
  };
}

export async function getAdminDisputes(searchParams: { status?: string; page?: string }) {
  const status = searchParams.status ?? "";
  const page = Math.max(1, parseInt(searchParams.page ?? "1", 10));
  const limit = 20;
  const offset = (page - 1) * limit;

  const where = status ? ["d.status = $1"] : [];
  const values = status ? [status] : [];

  const [rows, countRows] = await Promise.all([
    query<{
      id: string;
      order_id: string;
      seller_order_id: string | null;
      opened_by: string | null;
      reason: string | null;
      status: string;
      resolution: string | null;
      resolved_by: string | null;
      created_at: string;
      resolved_at: string | null;
      order_ref: string;
      customer_id: string;
    }>(
      `select d.id, d.order_id, d.seller_order_id, d.opened_by, d.reason, d.status, d.resolution, d.resolved_by, d.created_at, d.updated_at as resolved_at,
              o.ref as order_ref, o.customer_id
         from disputes d
         join orders o on o.id = d.order_id
        ${where.length ? `where ${where.join(" and ")}` : ""}
        order by d.created_at desc
        limit $${values.length + 1} offset $${values.length + 2}`,
      [...values, limit, offset],
    ),
    query<{ count: string }>(
      `select count(*)::text as count from disputes d ${where.length ? `where ${where.join(" and ")}` : ""}`,
      values,
    ),
  ]);

  return {
    disputes: rows,
    total: Number(countRows[0]?.count ?? 0),
    page,
    totalPages: Math.ceil(Number(countRows[0]?.count ?? 0) / limit),
  };
}

export async function getAdminCategories() {
  const rows = await query<{ slug: string; name: string; icon: string | null; is_active: boolean; sort_order: number }>(
    `select slug, name, icon, is_active, sort_order from product_categories order by sort_order asc, name asc`,
  );
  return rows;
}

export async function getAdminOrderDetail(orderId: string) {
  const rows = await query<{
    id: string;
    ref: string;
    status: string;
    subtotal: number;
    delivery_fee: number;
    discount_total: number;
    total: number;
    currency: string;
    address: string;
    city: string;
    phone: string | null;
    created_at: string;
    customer_name: string | null;
    customer_email: string | null;
    customer_phone: string | null;
    items: {
      id: string;
      product_id: string;
      product_name: string;
      quantity: number;
      unit_price: number;
      line_total: number;
      image_url: string | null;
    }[];
    seller_orders: {
      id: string;
      seller_id: string;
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
    }[];
  }>(
    `select o.id, o.ref, o.status, o.subtotal, o.delivery_fee, o.discount_total, o.total, o.currency,
            o.address, o.city, o.phone, o.created_at,
            c.name as customer_name, c.email as customer_email, c.phone as customer_phone,
            (select jsonb_agg(jsonb_build_object('id', oi.id, 'product_id', oi.product_id, 'product_name', oi.product_name, 'quantity', oi.quantity, 'unit_price', oi.unit_price, 'line_total', oi.line_total, 'image_url', oi.image_url))
               from order_items oi where oi.order_id = o.id) as items,
            (select jsonb_agg(jsonb_build_object('id', so.id, 'seller_id', so.seller_id, 'status', so.status, 'subtotal', so.subtotal, 'delivery_fee', so.delivery_fee, 'commission_amount', so.commission_amount, 'entitlement_amount', so.entitlement_amount, 'courier_name', so.courier_name, 'tracking_reference', so.tracking_reference, 'dispatched_at', so.dispatched_at, 'delivered_at', so.delivered_at, 'customer_confirmed_at', so.customer_confirmed_at))
               from seller_orders so where so.order_id = o.id) as seller_orders
       from orders o
       join customers c on c.id = o.customer_id
      where o.id = $1 limit 1`,
    [orderId],
  );
  return rows[0] ?? null;
}

export async function getAdminSellerDetail(sellerId: string) {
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
       from seller_profiles where id = $1 limit 1`,
    [sellerId],
  );
  return rows[0] ?? null;
}