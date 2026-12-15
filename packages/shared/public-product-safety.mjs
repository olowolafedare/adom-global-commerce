const TEST_PRODUCT_MARKER = /\btest\s+product\b|\bdon['’]t\s+purchase\b|\bdo\s+not\s+purchase\b/i;

/**
 * Keep explicitly marked test or non-purchasable records out of public
 * catalogue, cart, and checkout responses.
 * @param {{name?: unknown, blurb?: unknown} | null | undefined} product
 */
export function isPublicProduct(product) {
  if (!product) return false;
  const searchableText = `${String(product.name ?? "")} ${String(product.blurb ?? "")}`;
  return !TEST_PRODUCT_MARKER.test(searchableText);
}

export const PUBLIC_PRODUCT_SQL_FILTER = `
  lower(coalesce(p.name, '') || ' ' || coalesce(p.blurb, '')) not like '%test product%'
  and lower(coalesce(p.name, '') || ' ' || coalesce(p.blurb, '')) not like '%don''t purchase%'
  and lower(coalesce(p.name, '') || ' ' || coalesce(p.blurb, '')) not like '%do not purchase%'
`;
