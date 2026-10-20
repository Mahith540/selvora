# Selvora — boutique storefront + portfolio

Handwoven sarees and dresses from Hyderabad. Customers browse, then **order on WhatsApp** with a prefilled message. A private **Studio** (`/admin`) lets the owner manage products, photos, categories and the homepage. Every change shows up on open storefront tabs **live**.

- **Stack:** Next.js 16 (App Router) · TypeScript · Tailwind v4 · shadcn/ui (Base UI) · Zustand · Supabase (Postgres, Auth, Realtime, Storage) · Cloudflare Workers via OpenNext
- **Cost:** ₹0 to run on the Supabase free plan + Cloudflare Workers free plan

---

## 1. Quick start (local)

```bash
npm install
cp .env.example .env.local      # then fill it in (see below)
npm run dev                     # http://localhost:3000
```

Without Supabase keys the store still runs on the **built-in demo catalog** (`src/data/seed.ts`). The admin area shows setup instructions until Supabase is connected.

## 2. Environment variables

| Variable | Where | Purpose |
|---|---|---|
| `NEXT_PUBLIC_SITE_URL` | public | Your live URL — used in WhatsApp links, sitemap and social previews |
| `NEXT_PUBLIC_WHATSAPP_NUMBER` | public | Boutique number, digits only with country code (`919618410936`) |
| `NEXT_PUBLIC_SUPABASE_URL` | public | Supabase → Project Settings → API |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | public | Supabase → Project Settings → API Keys (`sb_publishable_…`; safe in the browser, protected by RLS). Legacy `NEXT_PUBLIC_SUPABASE_ANON_KEY` also works |
| `SUPABASE_SERVICE_ROLE_KEY` | **secret** | The `sb_secret_…` key (or legacy `service_role`). Server only. Used for login rate limiting and the seed scripts. Never expose it |
| `ADMIN_EMAIL` | **secret** | The one admin login (used only by `npm run seed:admin`) |
| `ADMIN_PASSWORD` | **secret** | 12+ characters, upper + lower case + a number |
| `PAYMENT_PROVIDER` | server | `disabled` (default). See *Payments* below |

`.env.local` is git-ignored. Never commit real keys or passwords.

## 3. Supabase setup (one time)

1. Create a project at [supabase.com](https://supabase.com) (region: **Mumbai**).
2. **SQL Editor → New query** → paste all of [`supabase/migrations/0001_init.sql`](supabase/migrations/0001_init.sql) → **Run**.
   This creates the tables, Row-Level Security policies, the public `media` storage bucket and the Realtime publication.
3. **Authentication → Sign In / Providers → Email** → turn **off** “Allow new users to sign up”.
4. Put the 3 Supabase values + `ADMIN_EMAIL` / `ADMIN_PASSWORD` into `.env.local`.
5. Create the admin and load the demo catalog:

```bash
npm run seed:admin       # creates/updates the single admin account
npm run seed:catalog     # optional: loads the demo products (re-runnable)
```

Sign in at **`/admin/login`** (it isn't linked anywhere on the public site).

### Adding products

- **Many at once:** Studio → Products → **Bulk add from photos**. Drop all photos; files named `Saree name F` / `P` / `B` (front, pallu, blouse) are grouped into one product in that order. Set category, price and colour per saree, tick any AI-model photos, then **Upload all**. Duplicate names are flagged — add the colour to the name.
- **One at a time:** Studio → Products → **Add one product** (full details: fabric story, styling, draping, sizes).
- **Prices:** edit directly in the Products list — type the new price and press Enter.

### Forgot / changing the admin password

Edit `ADMIN_PASSWORD` in `.env.local`, then run `npm run seed:admin` again. It updates the existing account.
Changing `ADMIN_EMAIL` and re-running makes the new email the **only** admin; the old account loses access immediately.

### How admin access is locked down

1. **Middleware** (`src/middleware.ts`) redirects anyone who isn't the admin away from `/admin/*`.
2. **Server check**: every admin page calls `requireAdmin()` (`src/lib/admin/auth.ts`).
3. **Database (RLS)**: every write policy requires `is_admin()`, which checks the single-row `admin_users` table. A unique index makes a second admin row impossible. Even a valid login for another user can't change anything.
4. **No sign-up route** exists, and sign-ups are disabled in Supabase.
5. **Login rate limit**: 5 failed attempts per IP / 10 per email per 15 minutes (`login_attempts` table, service role only).

## 4. How it works

| Feature | Where |
|---|---|
| WhatsApp messages (product, bag, general) | `src/lib/whatsapp/index.ts` |
| Enquiry + view tracking (feeds the live dashboard) | `src/lib/whatsapp/track.ts`, `enquiry_events`, `increment_product_view()` |
| Live storefront (prices, stock, new products, photos) | `src/components/store/catalog-provider.tsx` subscribes to Supabase Realtime and refetches |
| Image uploads | `src/lib/admin/upload.ts`: compressed in the browser into 480 / 960 / 1600px WebP |
| Image delivery on any host | `src/lib/image-loader.ts` (no paid image optimisation needed) |
| Categories (editable in Studio) | `categories` table, sub-categories via `parent_id` |
| Payments (not enabled) | `src/lib/payments/index.ts`: `PaymentProvider` interface + disabled stub |
| Brand copy (story, designer, hours, Instagram) | `src/config/site.ts` |

The full public catalog is loaded once and filtered in the browser. Filters are instant and live updates are trivial. This works comfortably up to a few thousand products.

### Adding a payment gateway later (e.g. Razorpay)

1. Create `src/lib/payments/razorpay.ts` implementing `PaymentProvider`.
2. Register it in `providers` in `src/lib/payments/index.ts`.
3. Set `PAYMENT_PROVIDER=razorpay` and the gateway keys. The UI checks `getPaymentProvider().isEnabled`.

## 5. Deploy to Cloudflare (free)

Live at **https://selvora.selvora-boutique.workers.dev**

One-time setup (already done for this project):

```bash
npx wrangler login
npx wrangler secret put SUPABASE_SERVICE_ROLE_KEY       # stored encrypted in Cloudflare
```

**No KV needed:** pages are pre-built at deploy and served from Workers static assets
(`open-next.config.ts` → static-assets incremental cache). The free KV tier only allows
1,000 writes/day, which ISR + frequent deploys exceeded. Freshness comes from the browser:
every storefront tab loads the live catalog from Supabase and stays in sync over Realtime;
products added after a deploy are rendered on demand.

Public build values live in **`.env.production`** (committed — it contains no secrets).

Every deploy after that:

```bash
npm run deploy
```

`scripts/deploy.mjs` builds with OpenNext, **moves `.env.local` aside during the build** (OpenNext would otherwise embed every `.env` file in the Worker), scans the output for your real secret values and aborts if any are found, then deploys. `.env.local` is always restored.

`npm run preview` runs the same build locally in the Workers runtime. Cloudflare's free plan allows 100,000 requests/day; the compressed Worker is ~2.3 MB (limit 3 MB).

### Moving to your own domain later

1. Buy the domain (Cloudflare Registrar sells at cost, or use any .in/.com registrar and point its nameservers to Cloudflare).
2. Cloudflare dashboard → Workers → `selvora` → **Settings → Domains & Routes → Add custom domain**.
3. Update `NEXT_PUBLIC_SITE_URL` in `.env.production` to `https://yourdomain.com` and run `npm run deploy`.
4. Supabase → Authentication → URL Configuration → set the **Site URL** to the new domain.

WhatsApp links, the sitemap, canonical URLs and social previews all follow `NEXT_PUBLIC_SITE_URL`. No code changes are needed.

### Keeping the free Supabase project awake

Free Supabase projects pause after 7 days with no traffic. Normal shop traffic keeps it awake. For quiet periods, the included GitHub Action (`.github/workflows/keepalive.yml`) pings the API daily. Add `SUPABASE_URL` and `SUPABASE_ANON_KEY` as repository secrets to enable it.

## 6. Scripts

| Command | What it does |
|---|---|
| `npm run dev` | Local dev server |
| `npm run build` | Next.js production build |
| `npm run typecheck` / `npm run lint` | Type check / lint |
| `npm run seed:admin` | Create or update the single admin |
| `npm run seed:catalog` (`-- --reset`) | Load demo catalog (or wipe and reload) |
| `npm run preview` / `npm run deploy` | Cloudflare build: local preview / deploy |
