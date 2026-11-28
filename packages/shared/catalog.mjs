import data from "./catalog.json" with { type: "json" };

export const PRODUCT_CATALOGUE = data.products;
export const CATEGORY_LIST = data.categories;
export const SELLER_NAMES = data.sellers;
export default data;