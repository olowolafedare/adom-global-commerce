import { query } from "./db";

export async function getCustomerProfile(customerId: string) {
  const rows = await query<{
    id: string;
    name: string | null;
    email: string;
    phone: string | null;
    recipient: string | null;
    address: string | null;
    city: string | null;
    region: string | null;
    country_code: string;
  }>(
    `select c.id, c.name, c.email, c.phone,
            a.recipient, a.address, a.city, a.region, a.country_code
       from customers c
       left join customer_addresses a on a.customer_id = c.id and a.is_default = true
      where c.id = $1 limit 1`,
    [customerId],
  );
  return rows[0] ?? null;
}

export async function getCustomerOrders(customerId: string) {
  const rows = await query<{
    id: string;
    ref: string;
    status: string;
    total: number;
    currency: string;
    created_at: string;
    address: string;
    city: string;
    phone: string | null;
    item_count: number;
  }>(
    `select o.id, o.ref, o.status, o.total, o.currency, o.created_at,
            o.address, o.city, o.phone,
            (select coalesce(sum(oi.quantity),0) from order_items oi where oi.order_id = o.id) as item_count
       from orders o
      where o.customer_id = $1
      order by o.created_at desc`,
    [customerId],
  );
  return rows;
}

export async function getOrderDetail(orderId: string, customerId: string) {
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
            (select jsonb_agg(jsonb_build_object('id', oi.id, 'product_id', oi.product_id, 'product_name', oi.product_name, 'quantity', oi.quantity, 'unit_price', oi.unit_price, 'line_total', oi.line_total, 'image_url', oi.image_url))
               from order_items oi where oi.order_id = o.id) as items,
            (select jsonb_agg(jsonb_build_object('id', so.id, 'seller_id', so.seller_id, 'status', so.status, 'subtotal', so.subtotal, 'delivery_fee', so.delivery_fee, 'commission_amount', so.commission_amount, 'entitlement_amount', so.entitlement_amount, 'courier_name', so.courier_name, 'tracking_reference', so.tracking_reference, 'dispatched_at', so.dispatched_at, 'delivered_at', so.delivered_at, 'customer_confirmed_at', so.customer_confirmed_at))
               from seller_orders so where so.order_id = o.id) as seller_orders
       from orders o
      where o.id = $1 and o.customer_id = $2 limit 1`,
    [orderId, customerId],
  );
  return rows[0] ?? null;
}

export async function getCustomerAddresses(customerId: string) {
  const rows = await query<{
    id: string;
    label: string;
    recipient: string | null;
    phone: string | null;
    address: string;
    city: string;
    region: string | null;
    country_code: string;
    is_default: boolean;
    created_at: string;
  }>(
    `select id, label, recipient, phone, address, city, region, country_code, is_default, created_at
       from customer_addresses
      where customer_id = $1
      order by is_default desc, created_at desc`,
    [customerId],
  );
  return rows;
}

export async function upsertCustomerAddress(customerId: string, data: {
  label?: string;
  recipient?: string | null;
  phone?: string | null;
  address: string;
  city: string;
  region?: string | null;
  countryCode?: string;
  isDefault?: boolean;
}) {
  const label = data.label ?? "Delivery address";
  const countryCode = (data.countryCode ?? "NG").toUpperCase();
  if (data.isDefault) {
    await query(`update customer_addresses set is_default = false where customer_id = $1`, [customerId]);
  }
  const rows = await query<{ id: string }>(
    `insert into customer_addresses (customer_id, label, recipient, phone, address, city, region, country_code, is_default)
     values ($1, $2, $3, $4, $5, $6, $7, $8, $9)
     returning id`,
    [customerId, label, data.recipient, data.phone, data.address, data.city, data.region, countryCode, Boolean(data.isDefault)],
  );
  return rows[0]?.id;
}

export async function deleteCustomerAddress(addressId: string, customerId: string) {
  await query(`delete from customer_addresses where id = $1 and customer_id = $2`, [addressId, customerId]);
}

export async function getCustomerWishlist(customerId: string) {
  const rows = await query<{
    product_id: string;
    name: string;
    seller: string;
    price: number;
    image: string | null;
    created_at: string;
  }>(
    `select p.id as product_id, p.name, p.seller, v.price, pi.url as image, wi.created_at
       from wishlist_items wi
       join wishlists w on w.id = wi.wishlist_id
       join products p on p.id = wi.product_id
       left join lateral (
         select price from product_variants where product_id = p.id order by is_default desc, created_at asc limit 1
       ) v on true
       left join lateral (
         select url from product_images where product_id = p.id order by position asc limit 1
       ) pi on true
      where w.customer_id = $1
      order by wi.created_at desc`,
    [customerId],
  );
  return rows;
}

export async function addToWishlist(customerId: string, productId: string) {
  await query(
    `insert into wishlists (customer_id) values ($1) on conflict (customer_id) do nothing`,
    [customerId],
  );
  await query(
    `insert into wishlist_items (wishlist_id, product_id)
     select id, $2 from wishlists where customer_id = $1
     on conflict (wishlist_id, product_id) do nothing`,
    [customerId, productId],
  );
}

export async function removeFromWishlist(customerId: string, productId: string) {
  await query(
    `delete from wishlist_items where wishlist_id = (select id from wishlists where customer_id = $1) and product_id = $2`,
    [customerId, productId],
  );
}
