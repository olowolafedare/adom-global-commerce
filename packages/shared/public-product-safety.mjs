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
