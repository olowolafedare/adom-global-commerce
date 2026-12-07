import raw from "../../../../packages/shared/catalog.json";

export type Product = {
  id: string;
  name: string;
  category: string;
  seller: string;
  location: string;
  price: number;
  oldPrice: number | null;
  badge: string;
  icon: string;
  image?: string | null;
  rating: number;
  reviews: number;
  stock: number;
  express: boolean;
  blurb: string;
  specs: string[];
  priceType?: "fixed" | "negotiable";
  deliveryFee?: number | null;
  buyerScope?: "local" | "international" | "both";
  condition?: string;
  deliveryMode?: string;
  deliveryTime?: string | null;
  country?: string;
  warranty?: string | null;
  returnPolicy?: string | null;
};

type CatalogueFile = {
  currency: string;
  deliveryFee: number;
  freeDeliveryFrom: number;
  categories: { id: string; label: string }[];
  sellers: string[];
  products: Product[];
};

const data = raw as unknown as CatalogueFile;

export const PRODUCT_CATALOGUE = data.products;
export const CATEGORY_LIST = data.categories;
export const SELLER_NAMES = data.sellers;
export const CURRENCY = data.currency;
export const DELIVERY_FEE = data.deliveryFee;
export const FREE_DELIVERY_FROM = data.freeDeliveryFrom;

export const PRODUCT_MAP = new Map(PRODUCT_CATALOGUE.map((product) => [product.id, product]));

export function productById(id: string): Product | undefined {
  return PRODUCT_MAP.get(id);
}

export function formatNaira(value: number): string {
  return `₦${Math.round(value).toLocaleString("en-NG")}`;
}

export function discountPercent(product: Product): number | null {
  if (!product.oldPrice || product.oldPrice <= product.price) return null;
  return Math.round(((product.oldPrice - product.price) / product.oldPrice) * 100);
}

export function categoryLabel(id: string): string {
  return CATEGORY_LIST.find((category) => category.id === id)?.label ?? "Everything";
}
