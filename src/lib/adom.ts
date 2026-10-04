// Adom shared domain helpers — categories, money, order lifecycle and seed catalog.

import type { LucideIcon } from "lucide-react";
import {
  Baby,
  Bike,
  Blend,
  BookOpen,
  Car,
  Cat,
  ChevronRight,
  Cpu,
  Dumbbell,
  Globe,
  Grid2x2,
  Hamburger,
  HeartPulse,
  Home,
  Shirt,
  Smartphone,
  Sofa,
  Sparkles,
  UtensilsCrossed,
} from "lucide-react";

/* ---------------------------------- Categories --------------------------------- */

export type CategoryId =
  | "electronics"
  | "phones"
  | "computers"
  | "fashion"
  | "beauty"
  | "home"
  | "appliances"
  | "groceries"
  | "food"
  | "automotive"
  | "health"
  | "sports"
  | "baby"
  | "books"
  | "services"
  | "other";

export interface CategoryDef {
  id: CategoryId;
  label: string;
  icon: LucideIcon;
  blurb: string;
}

export const CATEGORIES: CategoryDef[] = [
  { id: "food", label: "Food & Drinks", icon: Hamburger, blurb: "Meals, snacks & drinks near you" },
  { id: "groceries", label: "Groceries", icon: UtensilsCrossed, blurb: "Fresh produce & pantry staples" },
  { id: "electronics", label: "Electronics", icon: Cpu, blurb: "Audio, cameras & gadgets" },
  { id: "phones", label: "Phones & Tablets", icon: Smartphone, blurb: "New & used devices" },
  { id: "computers", label: "Computers", icon: Grid2x2, blurb: "Laptops, desktops & parts" },
  { id: "fashion", label: "Fashion", icon: Shirt, blurb: "Clothing, shoes & accessories" },
  { id: "beauty", label: "Beauty", icon: Sparkles, blurb: "Skincare, hair & fragrance" },
  { id: "home", label: "Home & Furniture", icon: Sofa, blurb: "Furniture & decor" },
  { id: "appliances", label: "Appliances", icon: Blend, blurb: "Kitchen & household machines" },
  { id: "health", label: "Health & Wellness", icon: HeartPulse, blurb: "Supplements & care" },
  { id: "sports", label: "Sports", icon: Dumbbell, blurb: "Fitness & outdoor gear" },
  { id: "baby", label: "Baby & Kids", icon: Baby, blurb: "Everything for little ones" },
  { id: "books", label: "Books", icon: BookOpen, blurb: "Printed & digital reads" },
  { id: "automotive", label: "Automotive", icon: Car, blurb: "Parts, tyres & accessories" },
  { id: "services", label: "Services", icon: Bike, blurb: "Repairs, lessons & gigs" },
  { id: "other", label: "Other", icon: Globe, blurb: "Everything else on the trail" },
];

export const CATEGORY_MAP = new Map(CATEGORIES.map((c) => [c.id, c]));

export function categoryLabel(id?: string): string {
  return CATEGORY_MAP.get((id ?? "other") as CategoryId)?.label ?? "Other";
}

export function categoryIcon(id?: string): LucideIcon {
  return CATEGORY_MAP.get((id ?? "other") as CategoryId)?.icon ?? ChevronRight;
}

/* ---------------------------------- Money -------------------------------------- */

export interface CurrencyDef {
  code: string;
  symbol: string;
  label: string;
  perUsd: number;
}

export const CURRENCIES: CurrencyDef[] = [
  { code: "USD", symbol: "$", label: "US Dollar", perUsd: 1 },
  { code: "NGN", symbol: "₦", label: "Nigerian Naira", perUsd: 1550 },
  { code: "KES", symbol: "KSh", label: "Kenyan Shilling", perUsd: 129 },
  { code: "GHS", symbol: "₵", label: "Ghanaian Cedi", perUsd: 15.5 },
  { code: "GBP", symbol: "£", label: "British Pound", perUsd: 0.78 },
  { code: "EUR", symbol: "€", label: "Euro", perUsd: 0.92 },
];

export const DEFAULT_CURRENCY = "USD";

export function currencyDef(code?: string): CurrencyDef {
  return (
    CURRENCIES.find((c) => c.code === code) ??
    CURRENCIES.find((c) => c.code === DEFAULT_CURRENCY)!
  );
}

/** Formats a USD amount into the given display currency. */
export function formatMoney(usdAmount: number, currencyCode?: string): string {
  const cur = currencyDef(currencyCode);
  const value = usdAmount * cur.perUsd;
  const decimals = cur.perUsd >= 10 ? 0 : 2;
  const formatted = value.toLocaleString("en-US", {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
  return `${cur.symbol}${formatted}`;
}

/* ---------------------------------- Order lifecycle ---------------------------- */

export type OrderStage =
  | "placed"
  | "seller_confirmed"
  | "preparing"
  | "picked_up"
  | "in_transit"
  | "arriving"
  | "delivered";

export interface StageDef {
  id: OrderStage;
  label: string;
  hint: string;
}

export const ORDER_STAGES: StageDef[] = [
  { id: "placed", label: "Order placed", hint: "We received your order" },
  { id: "seller_confirmed", label: "Seller confirmed", hint: "The seller accepted your order" },
  { id: "preparing", label: "Preparing", hint: "Your items are being packed" },
  { id: "picked_up", label: "Picked up", hint: "A rider collected your order" },
  { id: "in_transit", label: "In transit", hint: "Your order is on the move" },
  { id: "arriving", label: "Arriving", hint: "The rider is close by" },
  { id: "delivered", label: "Delivered", hint: "Enjoy — order complete" },
];

export function stageIndex(stage?: string): number {
  const idx = ORDER_STAGES.findIndex((s) => s.id === stage);
  return idx === -1 ? 0 : idx;
}

export function stageLabel(stage?: string): string {
  return ORDER_STAGES[stageIndex(stage)]?.label ?? "Order placed";
}

/* ---------------------------------- Rider / misc ------------------------------- */

export type AccountKind = "customer" | "seller" | "rider";

export const ACCOUNT_KIND_META: Record<
  AccountKind,
  { label: string; blurb: string }
> = {
  customer: { label: "Shop & order", blurb: "Buy products, order food and track every delivery." },
  seller: { label: "Sell on Adom", blurb: "Open a storefront and reach buyers everywhere." },
  rider: { label: "Deliver as a rider", blurb: "Earn money carrying orders on your route." },
};

export function newRef(prefix: string): string {
  const chars = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
  let out = "";
  for (let i = 0; i < 6; i += 1) {
    out += chars[Math.floor(Math.random() * chars.length)];
  }
  return `${prefix}-${out}`;
}

export function timeAgo(ts: number | undefined): string {
  if (!ts) return "";
  const diff = Date.now() - ts;
  const mins = Math.floor(diff / 60_000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 30) return `${days}d ago`;
  return new Date(ts).toLocaleDateString();
}

export function etaMinutes(distanceKm: number, kind: "delivery" | "pickup" = "delivery"): number {
  if (kind === "pickup") return 0;
  // Rough city-speed estimate: ~22km/h door to door + fixed 8 min pickup buffer.
  return Math.max(6, Math.round(8 + (distanceKm / 22) * 60));
}

/* ---------------------------------- Seed data ---------------------------------- */

export interface SeedProduct {
  name: string;
  category: CategoryId;
  store: string;
  condition: "new" | "used";
  price: number;
  oldPrice?: number;
  rating: number;
  reviews: number;
  stock: number;
  emoji: string;
  brand?: string;
  desc: string;
  specs: string[];
  express: boolean;
}

export interface SeedStore {
  slug: string;
  name: string;
  city: string;
  country: string;
  currency: string;
  rating: number;
  distanceKm: number;
  tagline: string;
  emoji: string;
}

export const SEED_STORES: SeedStore[] = [
  { slug: "trailhouse-outfitters", name: "Trailhouse Outfitters", city: "Lagos", country: "Nigeria", currency: "NGN", rating: 4.8, distanceKm: 1.2, tagline: "Outdoor gear & travel essentials", emoji: "🏕️" },
  { slug: "kitchen-canvas", name: "Kitchen Canvas", city: "Lagos", country: "Nigeria", currency: "NGN", rating: 4.6, distanceKm: 2.6, tagline: "Home-cooked meals, delivered warm", emoji: "🍲" },
  { slug: "greenbit-electronics", name: "GreenBit Electronics", city: "Nairobi", country: "Kenya", currency: "KES", rating: 4.7, distanceKm: 4.1, tagline: "Certified gadgets, fair prices", emoji: "🎧" },
  { slug: "sahel-fashion-house", name: "Sahel Fashion House", city: "Accra", country: "Ghana", currency: "GHS", rating: 4.5, distanceKm: 7.8, tagline: "Bold African prints, tailored fit", emoji: "🧵" },
  { slug: "peak-produce", name: "Peak Produce", city: "Lagos", country: "Nigeria", currency: "NGN", rating: 4.9, distanceKm: 0.8, tagline: "Farm-fresh groceries daily", emoji: "🥬" },
  { slug: "orbit-mobiles", name: "Orbit Mobiles", city: "London", country: "United Kingdom", currency: "GBP", rating: 4.4, distanceKm: 0, tagline: "Phones & tablets, global shipping", emoji: "📱" },
];

export const SEED_PRODUCTS: SeedProduct[] = [
  // Food & drinks — local delivery
  { name: "Jollof Trail Pack (serves 2)", category: "food", store: "kitchen-canvas", condition: "new", price: 9.5, oldPrice: 12, rating: 4.8, reviews: 214, stock: 40, emoji: "🍛", desc: "Smoky party jollof with grilled chicken, fried plantain and pepper sauce, packed hot for the ride.", specs: ["Serves 2", "Prepared fresh daily", "Spice level: medium"], express: true },
  { name: "Suya Street Skewers (4 pcs)", category: "food", store: "kitchen-canvas", condition: "new", price: 6.2, rating: 4.7, reviews: 158, stock: 60, emoji: "🍢", desc: "Beef skewers crusted in groundnut spice, served with onion, tomato and extra yaji.", specs: ["4 skewers", "Grilled to order"], express: true },
  { name: "Weekend Breakfast Bundle", category: "food", store: "kitchen-canvas", condition: "new", price: 11, oldPrice: 14, rating: 4.6, reviews: 92, stock: 25, emoji: "🍳", desc: "Eggs, toast, sausage, beans and fresh juice — the full camp breakfast in one box.", specs: ["Serves 1–2", "Add a note at checkout"], express: true },
  // Groceries
  { name: "Farm Basket: Tomatoes & Peppers (3kg)", category: "groceries", store: "peak-produce", condition: "new", price: 7.8, rating: 4.9, reviews: 341, stock: 80, emoji: "🫑", desc: "Hand-picked plum tomatoes, tatashe and scotch bonnet straight from partner farms this morning.", specs: ["3kg mixed basket", "Harvested within 24h"], express: true },
  { name: "Cold-Pressed Groundnut Oil (1L)", category: "groceries", store: "peak-produce", condition: "new", price: 12.5, oldPrice: 15, rating: 4.7, reviews: 122, stock: 45, emoji: "🫙", desc: "Unrefined groundnut oil, pressed weekly. Rich aroma for stews and frying.", specs: ["1 litre", "No additives"], express: true },
  { name: "Sun-Dried Hibiscus Leaves (500g)", category: "groceries", store: "peak-produce", condition: "new", price: 4.9, rating: 4.8, reviews: 87, stock: 120, emoji: "🌺", desc: "Zobo-grade hibiscus, sun-dried and sieved. Makes 15+ litres of tea.", specs: ["500g", "Food-grade packaging"], express: true },
  // Electronics
  { name: "Camp Wireless Headphones ANC", category: "electronics", store: "greenbit-electronics", condition: "new", price: 68, oldPrice: 89, rating: 4.6, reviews: 512, stock: 33, emoji: "🎧", desc: "40-hour battery, hybrid noise cancelling and a folding hinge that survives real backpacks.", specs: ["Bluetooth 5.3", "USB-C fast charge", "Foldable design"], brand: "GreenBit", express: true },
  { name: "Solar Power Bank 20,000mAh", category: "electronics", store: "greenbit-electronics", condition: "new", price: 34, oldPrice: 45, rating: 4.7, reviews: 289, stock: 51, emoji: "🔋", desc: "Charge three devices at once, top up from sunlight between camps, IP65 splash-proof shell.", specs: ["20,000mAh", "22.5W output", "Solar panel + torch"], brand: "GreenBit", express: true },
  { name: "Field Speaker Mini (IP67)", category: "electronics", store: "greenbit-electronics", condition: "used", price: 21, rating: 4.4, reviews: 66, stock: 8, emoji: "🔊", desc: "Certified pre-owned: light scuffs, tested battery at 90%+, 12-hour playtime, deep bass for its size.", specs: ["IP67 waterproof", "12h battery", "Grade B condition"], brand: "GreenBit", express: false },
  // Phones
  { name: "Orbit Phone X5 (256GB, New)", category: "phones", store: "orbit-mobiles", condition: "new", price: 429, oldPrice: 499, rating: 4.8, reviews: 903, stock: 17, emoji: "📱", desc: "6.7\" AMOLED, 50MP dual camera, 5000mAh battery and dual-sim for travellers crossing borders.", specs: ["8GB RAM / 256GB", "Dual SIM + eSIM", "2-year warranty"], brand: "Orbit", express: false },
  { name: "Orbit Tab Air 11 (Wi-Fi)", category: "phones", store: "orbit-mobiles", condition: "new", price: 239, rating: 4.5, reviews: 341, stock: 22, emoji: "📲", desc: "Slim 11-inch tablet with stylus support — notes, streaming and light field work.", specs: ["128GB storage", "Stylus compatible", "Octa-core"], brand: "Orbit", express: false },
  { name: "Classic Phone Case (Canvas Green)", category: "phones", store: "orbit-mobiles", condition: "new", price: 9.9, rating: 4.3, reviews: 1204, stock: 200, emoji: "🧢", desc: "Waxed-canvas phone case with leather corner bumpers. Fits Orbit X4/X5.", specs: ["Shock absorbing", "Fits X4 & X5"], brand: "Orbit", express: true },
  // Fashion
  { name: "Sahel Ankara Bomber Jacket", category: "fashion", store: "sahel-fashion-house", condition: "new", price: 52, oldPrice: 65, rating: 4.7, reviews: 178, stock: 30, emoji: "🧥", desc: "Hand-cut Ankara print on a quilted bomber shell with a hidden inside pocket for passports.", specs: ["100% cotton shell", "Unisex S–XXL", "Made in Accra"], express: false },
  { name: "Trail Sneakers (Canvas Green)", category: "fashion", store: "sahel-fashion-house", condition: "new", price: 44, rating: 4.6, reviews: 256, stock: 40, emoji: "👟", desc: "Lightweight canvas sneakers with a rubber trail sole. Built for city miles and market runs.", specs: ["Sizes 38–46", "Rubber grip sole"], express: true },
  { name: "Kente Weekender Duffel", category: "fashion", store: "sahel-fashion-house", condition: "new", price: 38, oldPrice: 48, rating: 4.8, reviews: 143, stock: 18, emoji: "🎒", desc: "Kente-accented duffel with waxed base, laptop sleeve and a shoulder strap that actually pads.", specs: ["35L capacity", "Fits 16\" laptop"], express: false },
  // Sports
  { name: "Basecamp Trekking Backpack 45L", category: "sports", store: "trailhouse-outfitters", condition: "new", price: 89, oldPrice: 110, rating: 4.9, reviews: 621, stock: 14, emoji: "🎒", desc: "The Adom icon pack: forest-green canvas, leather straps, rain cover included, 45 litres of honest space.", specs: ["45L volume", "Rain cover included", "Lifetime strap repair"], brand: "Basecamp", express: true },
  { name: "Camping Hammock with Straps", category: "sports", store: "trailhouse-outfitters", condition: "new", price: 26, rating: 4.7, reviews: 198, stock: 60, emoji: "🪢", desc: "Double parachute hammock, packs to the size of a water bottle, holds 300kg.", specs: ["300kg rating", "Straps included"], brand: "Basecamp", express: true },
  { name: "Titanium Camp Mug 450ml", category: "sports", store: "trailhouse-outfitters", condition: "new", price: 17.5, rating: 4.6, reviews: 89, stock: 75, emoji: "🥤", desc: "Feather-light titanium mug that never tastes of yesterday's coffee.", specs: ["450ml", "88g weight"], brand: "Basecamp", express: true },
  // Home
  { name: "Handwoven Storage Basket Set", category: "home", store: "trailhouse-outfitters", condition: "new", price: 31, rating: 4.5, reviews: 74, stock: 26, emoji: "🧺", desc: "Set of three elephant-grass baskets, fair-trade woven in Bolgatanga. Tough enough for firewood or toys.", specs: ["Set of 3", "Fair-trade certified"], express: false },
  // Beauty
  { name: "Shea & Neem Body Butter (250g)", category: "beauty", store: "sahel-fashion-house", condition: "new", price: 13, rating: 4.8, reviews: 312, stock: 90, emoji: "🧴", desc: "Whipped raw shea blended with neem and moringa. No fragrance, just moisturised.", specs: ["250g jar", "Fragrance-free"], express: true },
  // Services
  { name: "Phone Screen Repair (Walk-in)", category: "services", store: "greenbit-electronics", condition: "new", price: 25, rating: 4.5, reviews: 210, stock: 10, emoji: "🛠️", desc: "Book a slot and a certified technician replaces your cracked screen same day. Parts included.", specs: ["Same-day service", "90-day warranty"], express: false },
  // Books
  { name: "The Market Atlas: Selling Across Africa", category: "books", store: "trailhouse-outfitters", condition: "used", price: 8.5, rating: 4.4, reviews: 39, stock: 12, emoji: "📗", desc: "Pre-owned paperback in great shape — a field guide to cross-border trade for small sellers.", specs: ["Paperback, 288 pages", "Good condition"], express: false },
];
