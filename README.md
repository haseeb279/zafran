# Zafran — White-label Restaurant Platform

A multi-tenant restaurant web app built for Indian, Pakistani and Arabic restaurants. It includes:

- **The restaurant's own website**: a dark, gold-accented design available in English, Arabic and Urdu. Arabic and Urdu pages read right-to-left.
- **Online ordering and payments**: delivery, pickup and dine-in, paid by card through Tap or Stripe, or with cash on arrival.
- **An admin console**: restaurant owners manage their menu, prices, website text, SEO, branding, orders and staff without a developer.
- **Built for resale**: one deployment serves any number of restaurants. Each one gets its own domain, brand and payment account.
- **Dine-in service**: table QR ordering, call-waiter, request-bill and split bills.
- **Kitchen display**, **sales analytics with rankings**, **promo codes**, **loyalty points**, **multi-branch** support and **WhatsApp/webhook notifications**.

---

## 1. Technology stack and why

| Layer | Choice | Why |
|---|---|---|
| Language | **TypeScript** (front to back) | One language for the web app, the API and the future React Native app. Type checking catches bugs before they ship. |
| Framework | **Next.js 15 (App Router, React 19)** | Pages render on the server, which is the best option for SEO. Server Actions handle admin forms. API routes are built in. |
| Database | **PostgreSQL + Prisma 6** | Proven at scale. Prisma provides type-safe queries and migrations. Works with Neon, Supabase, RDS or a self-hosted server. |
| Styling | **Tailwind CSS v4** + CSS variables | Each tenant's brand colours are injected at runtime, so no rebuild is needed per client. |
| Payments | **Tap Payments** (GCC) + **Stripe** behind a common gateway interface | Tap covers Qatar, KSA, Kuwait, Bahrain, Oman and the UAE (cards, Apple Pay, NAPS, KNET, mada, Benefit). Stripe covers the UAE, UK, EU and US. |
| Auth | JWT (jose) + bcrypt, httpOnly cookies | No vendor lock-in. Sessions are scoped to one tenant. |
| Media | Any S3-compatible bucket (Cloudflare R2 recommended) | Cheap and fast, with a CDN in front. |
| Mobile (phase 2) | **React Native + Expo** | Reuses the TypeScript types and the `/api/v1` endpoints. Publish one white-label app per restaurant. |

---

## 2. Quick start

```bash
cp .env.example .env            # set DATABASE_URL, AUTH_SECRET, MASTER_KEY
npm install
npm run db:push                 # create tables
npm run db:seed                 # demo "Dastarkhwan": 2 branches, 20 tables, 29 dishes, ~1,150 orders of history
npm run dev
```

- Storefront: http://localhost:3000
- Admin: http://localhost:3000/admin, signing in as `owner@demo.com` / `ChangeMe!2026`
- Branch-limited staff demo: `kitchen.pearl@demo.com` / `ChangeMe!2026` (sees only The Pearl)
- Kitchen display: http://localhost:3000/admin/kitchen (open it on a wall tablet or TV)
- Table QR: Admin → Tables & bills → "open as guest", or print the QR cards

## 3. Onboarding a new client (white-label)

```bash
npm run tenant:create -- --name "Spice Route" --slug spice-route \
  --domain spiceroute.ae,www.spiceroute.ae --email owner@spiceroute.ae \
  --password "S3cure!Pass2026" --currency AED --timezone Asia/Dubai \
  --locales en,ar --country 971
```

Then:

1. Point the client's DNS to your deployment and add the domain in Vercel (or your reverse proxy).
2. The owner signs in at `https://spiceroute.ae/admin` and sets up the rest in the console:
   - Brand: theme presets, colours, fonts, logo
   - Menu and prices, with photos, options and add-ons
   - Website content, opening hours, SEO, Google Analytics
   - Their own Tap or Stripe keys, encrypted at rest
3. Optional: set `PLATFORM_DOMAIN=yourplatform.com` so every tenant also works at `<slug>.yourplatform.com` straight away. This is useful for trials and demos before the client's DNS is ready.

## 4. What the restaurant controls from /admin

| Section | Capabilities |
|---|---|
| **Dashboard** | Today's and 30-day revenue, active orders, average ticket, top dishes |
| **Orders** | Live kanban board that refreshes automatically and chimes on new orders. One-click status changes: received → preparing → ready → out for delivery → completed. |
| **Menu & prices** | Categories and dishes in every language; price and compare-at price; photo upload; option groups (sizes, spice level, add-ons with price changes); dietary labels; spice level; calories; signature flag; sold-out toggle; per-dish SEO title, description and URL |
| **Website content** | Hero, tagline, announcement bar, story, address, phone, WhatsApp, map link, Instagram, weekly hours (including past midnight) |
| **SEO & analytics** | Per-language meta tags, keywords, cuisines, price range, coordinates, social share image, Google Search Console verification, GA4, live Google preview |
| **Brand & ordering** | 5 luxury theme presets plus full colour, font and radius control; logo and app icon; languages and default language; currency and timezone; delivery / pickup / dine-in; delivery fee, free-delivery threshold, minimum order, VAT (inclusive or exclusive), prep time; pause ordering |
| **Payments** | Choose Tap or Stripe or offline only; enter keys (encrypted, never shown again); webhook URLs shown ready to copy |
| **Team** | Owner / Manager / Staff roles |

## 5. Guest & service features

| Feature | How it works |
|---|---|
| **Spice & special instructions** | Every dish line has a Mild / Normal / Spicy choice and a note field, set in the dish dialog and editable on each cart line. The owner switches spice choice off per dish (desserts, drinks, breads). Both show prominently on the kitchen ticket. |
| **Table QR ordering** | Admin → Tables creates tables ("1-12, Patio 1-4") and prints QR tent cards. Scanning a QR locks the guest's phone to that table. Guests can also type a table number at checkout. |
| **Dine-in payment, per restaurant** | **Pay at the end**: orders go to one running table bill, paid at the counter or online (whole, or **split equally**, each guest paying from their own phone). **Pay when ordering**: each order is paid before it reaches the kitchen. |
| **Call waiter / request bill** | Buttons on the guest's phone flash on the kitchen display and the Tables screen until staff acknowledge them. |
| **Ratings** | After an order is ready or completed, the guest rates it overall and per dish. Dishes with 3 or more ratings show ★ 4.8 on the menu. |
| **Goes well with** | The cart suggests dishes most often ordered together (90-day co-occurrence, scored by lift), falling back to bestsellers. |
| **Time-based menus** | Each category can have days, a time window (which may cross midnight, e.g. a suhoor menu) and a date range (e.g. Ramadan). Outside those times it shows "Served 17:30–21:00 · Available later" and can't be ordered. |
| **Promo codes** | % off (with a cap), a fixed amount off, or free delivery; minimum order, start and end dates, total uses, and uses per guest (by phone number). Usage and the revenue each code drove are tracked. |
| **Loyalty points** | Points are earned on completed orders (rate set by the owner) and redeemed at checkout up to a percentage cap. Redeeming requires a **WhatsApp one-time code**, so nobody can spend someone else's points. Cancelling an order reverses the points. |
| **Multi-branch** | Each branch has its own address, hours, tables, sold-out list, kitchen screen and sales filter. Staff can be limited to one branch. Guests choose a branch, and a table QR selects it automatically. |

## 6. Kitchen, analytics & notifications

- **Kitchen display** (`/admin/kitchen`): New → Cooking → Ready columns with one-tap progress and live timers that turn amber, then red, past the prep time. Spice and notes are highlighted. It chimes on new orders, shows table alerts, and can be filtered by branch.
- **Analytics** (`/admin/analytics`):
  - Preset or custom date ranges, by branch, with every KPI compared against the previous period
  - Revenue by day, service mix, and a weekday-by-hour heatmap of busy times
  - **Rankings:** most ordered, top earners, highly rated, trending, slow movers, order reach
  - **Menu-engineering matrix**, using the food cost entered per dish: Stars / Workhorses / Puzzles / Dogs, each with an action hint
  - A full per-dish table, and CSV export that opens in Excel
- **Notifications** (Admin → Notifications): WhatsApp Cloud API (new-order alerts to staff, status updates to guests, loyalty codes) and a **signed webhook** (Zapier, Make, n8n, POS) for `order.created`, `order.status`, `table.waiter` and `table.bill`. Nothing breaks while these aren't connected; the setup steps and template wording are on the page.

## 7. SEO (built in)

- Pages are server-rendered with per-language URLs (`/en/menu`, `/ar/menu`, `/ur/menu`), including `hreflang` and `x-default`.
- Canonical URLs, Open Graph tags and Twitter cards are set on every page, and every dish has its own indexable page.
- schema.org data: `Restaurant` (with hours, geo and `OrderAction`), `Menu`, `MenuSection`, `MenuItem` (with offers and diet labels) and `BreadcrumbList`.
- The sitemap (`/sitemap.xml`, with language alternates and images) and `robots.txt` are generated per tenant.
- A PWA manifest is generated per tenant, so customers can add each restaurant's site to their home screen today.

## 8. Architecture

```
src/
  middleware.ts               locale routing + admin route guard (edge)
  app/
    [locale]/                 storefront: home, menu, dish, checkout, order tracking
    admin/                    console (login + (panel) routes) + server actions
    api/v1/                   public JSON API — menu, checkout, order status, retry payment
    api/webhooks/             stripe/[tenantId], tap/[tenantId]
    sitemap.ts robots.ts manifest.ts
  lib/
    tenant.ts                 host → tenant resolution (custom domain / subdomain / default)
    checkout.ts               authoritative pricing & order creation
    payments/                 PaymentProvider interface + stripe.ts + tap.ts (orders & table-bill shares)
    analytics.ts              pure analytics engine (rankings, heatmap, menu engineering)
    notify.ts                 WhatsApp Cloud API + signed webhooks
    promo.ts loyalty.ts       promo codes; points + WhatsApp OTP
    schedule.ts tables.ts     time-based menus; table sessions & bills
    recommend.ts              "goes well with" co-occurrence
    crypto.ts                 AES-256-GCM for tenant payment keys
    i18n.ts dictionaries.ts   EN / AR / UR, RTL, localised-field helpers
  components/store/           storefront UI (cart, dialog, menu browser, checkout, tracker)
  components/admin/           console UI kit (localised fields, image upload, option editor…)
prisma/schema.prisma          multi-tenant data model
```

**Multi-tenancy.** Every row carries a `tenantId`. Each request resolves its tenant from the `Host` header, and every query filters on it. An admin session is bound to one tenant, so a token from restaurant A is rejected on restaurant B.

**Order integrity.** The browser only sends item IDs, option IDs and quantities. The server re-reads prices, validates the option rules, applies fees and tax, and assigns a sequential order number per restaurant inside a database transaction.

**Payments.** Order status is never trusted from the browser or from a webhook body. The Stripe webhook signature is verified. For Tap, the charge is re-fetched with the tenant's secret key. The order page also re-checks with the gateway when the customer returns, so a delayed webhook doesn't leave an order stuck. Cancelled or failed payments can be retried on the same order.

**Adding a gateway** (MyFatoorah, Checkout.com, Razorpay for India, Safepay or JazzCash for Pakistan) means implementing `PaymentProvider` in `src/lib/payments/` and registering it. No other code changes.

## 9. Deploying

- **Recommended:** Vercel (app) + Neon or Supabase (Postgres) + Cloudflare R2 (images). Run `npm run db:deploy` on release.
- **GCC data residency:** deploy the Docker / Node build on AWS me-central-1 (UAE) or Bahrain, or on Azure Qatar Central, using a regional Postgres.
- Set `AUTH_SECRET` and `MASTER_KEY` to long random values. **Never rotate `MASTER_KEY`** without re-encrypting the tenants' payment keys.

## 10. Mobile app (phase 2)

`GET /api/v1/menu` returns the tenant's brand, branches, ordering rules and full localised menu in one call. `POST /api/v1/checkout`, `GET /api/v1/orders/:id`, `POST /api/v1/orders/:id/rate`, `/api/v1/promo`, `/api/v1/loyalty/*`, `/api/v1/recommendations` and `/api/v1/table/:token` (bill, call, pay) cover everything the app needs. The plan is an Expo app that reads `TENANT_HOST` at build time, so one codebase produces a separately branded App Store / Play Store listing per client. Add push notifications (Expo Notifications) for order status.

## 11. Production-hardening checklist (recommended next steps)

- [ ] Rate-limit `/admin/login` and `/api/v1/checkout` (e.g. Upstash Ratelimit)
- [ ] Email receipts (Resend) alongside WhatsApp
- [ ] Super-admin console for your agency (list tenants, suspend, billing), replacing the CLI
- [ ] Delivery zones / fees by distance; scheduled (future-time) orders
- [ ] Table reservations; kitchen receipt printing (ESC/POS)
- [ ] Refunds from the console; daily sales export (CSV / Excel)
- [ ] Automated tests (Vitest for `lib/`, Playwright for checkout) and CI
- [ ] Error monitoring (Sentry) and uptime checks
# zafran
