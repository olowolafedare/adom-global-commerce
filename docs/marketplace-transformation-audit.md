# Adom Global Commerce — Marketplace Transformation Audit

Status key: **Implemented** · **Partial** · **Awaiting configuration** · **Not implemented** · **Blocked**

Production origin (must be preserved): `https://adom-global-commerce.xedruo.com`

## 1. Current architecture

```mermaid
flowchart LR
  Browser -->|SPA assets| CFStatic[Cloudflare Workers Static Assets<br/>./dist, SPA fallback]
  Browser -->|/api/* run_worker_first| Worker[Cloudflare Worker<br/>apps/worker + Hono app server/app.mjs]
  Worker -->|DATABASE_URL / Hyperdrive| Neon[(Neon PostgreSQL<br/>adom_global_commerce_db)]
  Worker -->|R2 binding| PublicBucket[(R2 adom-public-media)]
  Worker -->|PRIVATE_DOCUMENTS| PrivateBucket[(R2 adom-private-documents)]
  Worker -->|Google OAuth application flow| CentralAuth[Xedruo Central Auth<br/>auth.xedruo.com]
  Worker -->|KV / Queue bindings| KVQu[(CACHE_KV / ADOM_TASKS queue)]
  Frontend[React 19 + Vite CSR<br/>apps/web/src] -->|relative /api calls| Worker
```

- Frontend: React 19 pure client-side rendering, `BrowserRouter`, single `AdomProvider` in `apps/web/src/main.tsx`, route-scoped `RouteErrorBoundary` per page.
- Backend: Hono app (`server/app.mjs`) running in a Cloudflare Worker (`wrangler.jsonc`, `nodejs_compat`, Hyperdrive binding present). Static assets served from `./dist` with `/api/*` routed to the Worker first.
- Database: Neon PostgreSQL via `pg`/Drizzle; schema source of truth `packages/database/schema/index.mjs`.
- Auth: Xedruo Central Auth (Google application login exchange). Local DB-backed session cookie `adom_session` (HttpOnly, SameSite=Lax, Path=/, Secure in production).

## 2. Frontend route inventory (`apps/web/src/main.tsx`)

| Route | Component | Status |
|---|---|---|
| `*` (home) | `AdomPlatformLanding` | Implemented |
| `category/:categoryId` | `CategoryPage` | Implemented |
| `product/:productId` | `ProductDetailPage` | Implemented |
| `sell` | `SellPage` | Partial (seller product submission exists; no seller centre) |
| `account` | `AccountPage` | Implemented |
| `account/profile` | `AccountProfile` | Implemented |
| `account/orders` | `AccountOrders` | Implemented |
| `account/addresses` | `AccountAddresses` | Implemented |
| `admin` | `AdminPage` | Partial (single page; sub-pages below not built) |
| `cart` | `CartPage` | Implemented |

Not yet built (required): `/seller/register`, `/seller/dashboard`, `/seller/products`,
`/seller/orders`, `/seller/earnings`, `/seller/payouts`, `/seller/store`, `/seller/settings`;
`/admin/products`, `/admin/sellers`, `/admin/orders`, `/admin/payments`, `/admin/commissions`,
`/admin/payouts`, `/admin/refunds`, `/admin/disputes`, `/admin/categories`, `/admin/customers`, `/admin/settings`.

## 3. Backend / API inventory

Mounted in `server/app.mjs`: `authRoutes` at `/api/auth`; `productRoutes`, `orderRoutes`,
`customerRoutes`, `sellerRoutes`, `adminRoutes` at `/api`; `GET /api/config`, `GET /api/health`,
`GET /api/media/*` (R2 public media).

| Endpoint | Auth | Notes |
|---|---|---|
| `GET /api/products`, `GET /api/products/:id` | public | Only `status in ('active','approved')` exposed |
| `POST /api/products/:id/reviews` | customer | Exists |
| `GET /api/categories` | public | Validated array response |
| `POST /api/seller/products/media` | customer | R2 public bucket, key `seller-product-media/{customerId}/{uuid}.{ext}` |
| `POST /api/seller/products` | customer | Creates product as `pending_review` (moderation required) |
| `POST /api/seller/register` | customer | Auto-activates seller; 503-guarded until migration 0006 applied |
| `GET /api/seller/me` | customer | Returns seller profile + membership role; empty pre-0006 |
| `GET/PUT /api/cart` | customer | Server cart; unknown/local product IDs skipped, cart row auto-created |
| `GET/POST/DELETE /api/addresses[/:id]` | customer | Default address management |
| `GET /api/orders` | customer | Maps `ref→reference`, `status→stage`, `created_at→placedAt` |
| `POST /api/orders` | customer | Public-status + availability filter; atomic inventory decrement (`quantity >= $qty`), rollback on `INSUFFICIENT_STOCK`; delivery grouped per seller |
| `POST /api/guest-checkout` | public | Exists |
| `GET /api/customers`, `PATCH /api/customers/profile` | customer | Role from session/`adom_roles`, not a `users.role` column |
| `POST /api/customers/privacy/request` | customer | Export/delete request |
| `GET /api/admin/overview`, `GET /api/admin/orders`, `PATCH /api/admin/orders/:id/status` | admin | Exists |
| `GET /api/admin/products`, `POST/PATCH/DELETE /api/admin/products[/:id]` | admin | `seller` is a legacy free-text column |
| `POST /api/admin/products/:id/moderate` | admin | `approve/reject/suspend/restore/archive`; reject requires reason; writes `product_moderation_history` (tolerates pre-0006 DB) + `audit_logs` |
| `GET /api/admin/categories`, `POST /api/admin/products/media` | admin | Exists |
| Auth: `/api/auth/google/login/start`, `/register/start`, `/google/callback`, `/session`, `/login`, `/register`, `/logout` | — | Google-only UI; credential endpoints remain server-side |

## 4. Database schema summary

Migration files: `0000_cloudy_bedlam`, `0001_pink_lizard`, `0002_frozen_squirrel`,
`0003_calm_fox`, `0004_adom_marketplace_categories`, `0005_seller_marketplace_terms`,
`0006_marketplace_foundation` (prepared, **not applied**).

Journal (`meta/_journal.json`) registers idx0–4 = `0000, 0001, 0004, 0005, 0006`. `0002` and
`0003` exist as files and were applied to the production DB out-of-band (recorded by SHA256);
they are deliberately **not** renumbered into the journal because `drizzle-kit migrate` would
re-run their non-idempotent `CREATE TABLE` statements. See §9.

Core tables: `users` (`auth_subject` = Central Auth identity), `adom_roles`
(`identity_id` ↔ `users.auth_subject`), `customers`, `customer_addresses`, `sessions`,
`products`, `product_categories`, `product_variants`, `inventory`, `inventory_movements`,
`carts`, `cart_items`, `orders`, `order_items`, `payments`, `payment_events`, `refunds`,
`audit_logs`, `privacy_requests`.

Marketplace services (`server/lib/marketplace/`, implemented + tested):
`money.mjs` (decimal-string → integer kobo, half-up; `BigInt` commission math),
`commissions.mjs` (default 1000 bps = 10%; category override wins; snapshot),
`ledger.mjs` (append-only entry builders with idempotency keys),
`moderation.mjs` (validated status transition graph),
`order-split.mjs` (multi-seller split, per-seller delivery = max item fee).

## 5. Auth flow

1. UI is Google-only (`AuthDialog`); no ID/password fields are rendered.
2. `GET /api/auth/google/login/start` stores a sealed application-login transaction cookie
   (`Path=/api/auth/google`, so the callback also receives it) and an optional
   `adom_auth_return_to` cookie when a valid non-`/` `next` is supplied.
3. Google → Central Auth → Adom `/api/auth/google/callback?code&state`.
4. Callback validates state, exchanges the code at Central Auth
   (`POST /v1/oauth/google/application/exchange`, Bearer API key), provisions the local
   `users`/`customers` rows from the Central Auth identity id, creates the local session.
5. **Redirect rule (reconciled):** success returns to the intended destination cookie if
   present and allowlisted (`/`, `/account`, `/orders`, `/cart`, `/addresses`), otherwise
   `/` — login/registration never force-redirect to the profile dashboard. Cart contents
   are preserved (local cart is the source of truth; server cart sync is additive).
6. Registration-link completion honours the sealed registration `returnTo` the same way.
7. Failure redirects to `/account?auth_error=oauth_failed` (account page surfaces the error).

Authorization is server-side on every route (`requireCustomer` / `requireAdmin`); identity
always comes from the session, never from client-submitted fields. `adom_roles` is preserved.

## 6. Payment flow

**Not implemented.** No Paystack/Flutterwave/Stripe/Kuda/Moniepoint integration, webhook
verification, or charge flow exists in code. Only a `PAYMENT_WEBHOOK_SECRET=Pending` placeholder
in `.env.example`, plus dormant `payments` / `payment_events` / `refunds` tables.
No provider is claimed anywhere. Checkout currently records orders without taking payment.

## 7. R2 implementation

- `R2` binding → `adom-public-media`: seller/admin product media uploads; served via
  `GET /api/media/*`. Keys are namespaced by uploader (`seller-product-media/{customerId}/…`).
- `PRIVATE_DOCUMENTS` binding → `adom-private-documents`: configured in `wrangler.jsonc`;
  not yet used by seller verification documents (activates with seller centre, §10).
- Missing/failed product image falls back to the Artwork icon (`ProductArt`) across
  storefront, search, categories, PDP, cart, checkout, orders, admin.

## 8. Proposed Next.js architecture (decision gate, not yet executed)

Target (per mandate): Next.js App Router + React + TypeScript + Tailwind, Neon via Drizzle,
Zod-validated route handlers/server actions, R2 bindings, deployed to Cloudflare Workers.

Before scaffolding, verify against the live Worker config:
1. Supported adapter (OpenNext for Cloudflare) version vs `compatibility_date 2026-11-26`
   and `nodejs_compat`; SSR/cookies/session behaviour parity with the current Hono app.
2. Neon connection strategy from Workers (Hyperdrive binding already configured).
3. R2 binding access (`public`/`private`) from server components/route handlers.
4. Static-asset serving replacement for the current `./dist` SPA fallback.
5. No-deploy constraint: compatibility can only be fully proven by a deploy, which is out of
   scope for the current chunk — therefore the migration is staged, not big-bang.

Recommended sequence: keep the tested marketplace services and API semantics; port
route-by-route (auth → catalogue → cart/checkout → seller centre → admin), preserving the
production origin and all API contracts during transition.

## 9. Proposed DB changes and migration risks

`0006_marketplace_foundation.sql` (additive only, reversible):
`seller_profiles` (owner unique), `seller_members` (PK seller+user),
`seller_orders` (unique order+seller; commission snapshot fields; courier/tracking/dispatch/
customer-confirmation fields), `product_moderation_history`, `product_reviews`,
`platform_commissions` (unique scope+category; seeded default 1000 bps),
`seller_ledger_entries` (unique `idempotency_key`, `numeric(12,2)`),
`seller_payouts`, `wishlists`/`wishlist_items`, `notifications`, `disputes`.

Risks:
- **Journal gap:** `0002`/`0003` are applied in production but absent from `_journal.json`.
  Do not renumber; apply future migrations by file order awareness or reconcile the journal
  with a dedicated, reviewed change. `drizzle-kit migrate` will not discover `0002`.
- 0006 must be applied transactionally and verified (tables, indexes, seed row) before
  seller registration/moderation-history writes fully activate; code guards return 503 /
  skip history inserts pre-migration.
- Amounts use `numeric(12,2)`; all arithmetic in code is integer minor units via `BigInt`.
- Schema drift noted: Drizzle `cart_items` declares `variant_id NOT NULL` + PK
  `(cart_id, variant_id)`, while the migrated DB has nullable `variant_id` + unique
  `(cart_id, product_id, variant_id)`. Left unchanged deliberately; keep SQL handlers
  aligned with the migrated DB.

## 10. Implementation sequence

1. **Done:** marketplace services (money/commissions/ledger/moderation/order-split) + tests;
   moderation enforcement (seller submissions → `pending_review`; public queries filter
   `active|approved`; admin moderate endpoint + audit); checkout public-status filter and
   atomic inventory decrement; seller register/me endpoints (guarded); login redirect
   reconciliation to intended destination or `/`.
2. **Next:** apply migration 0006 (approval required); seller document upload to
   `adom-private-documents`; persist `seller_orders` + commission/ledger entries at checkout
   using `splitLinesBySeller`/`buildOrderConfirmedEntries`.
3. **Then:** delivery state machine (`awaiting_processing → processing → ready_for_dispatch →
   dispatched → in_transit → delivered`, plus `delivery_failed/cancelled/returned`) with
   customer confirmation gating payout eligibility; payout flow after delivery confirmation +
   verified payment + no blocking dispute/refund/reversal.
4. **Payments:** select/provider-configure, then implement charge + webhook verification,
   `payment_events`, refunds/disputes. Blocked on provider decision — do not fabricate.
5. **UI:** Seller Centre (`/seller/*`) and admin sub-pages (`/admin/*`) per §2; notifications
   (in-app persistent; email/SMS/WhatsApp only when configured and tested).
6. **Next.js migration:** execute §8 decision gate, then port route-by-route.

## 11. Features to preserve

Production origin `https://adom-global-commerce.xedruo.com`; Google-only Central Auth login
with sealed transaction cookies; DB-backed session cookie semantics; local-first cart with
server sync; per-seller delivery grouping at checkout; Artwork-icon image fallback;
route-scoped error boundaries with correlation IDs; audit logging of privileged actions;
`adom_roles` + Central Auth `auth_subject` identity model; existing orders/products/R2 data.
