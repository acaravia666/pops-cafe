# Pops — Backend

REST API backend for Pops, a dessert café order-and-pickup app. Built with Next.js 14 App Router (API routes only), Supabase (PostgreSQL + Realtime), and TypeScript. Deployed to Vercel.

---

## Environment Variables

Create a `.env.local` file at the project root:

```env
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key
ADMIN_PASSWORD=choose-a-secure-password
```

| Variable                        | Where to find it                                              |
|---------------------------------|---------------------------------------------------------------|
| `NEXT_PUBLIC_SUPABASE_URL`      | Supabase Dashboard → Project Settings → API → Project URL    |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Supabase Dashboard → Project Settings → API → anon public    |
| `SUPABASE_SERVICE_ROLE_KEY`     | Supabase Dashboard → Project Settings → API → service_role   |
| `ADMIN_PASSWORD`                | Any secret string — sent as `x-admin-password` request header |

---

## Supabase Setup

### 1. Create the database schema

Run the following SQL in **Supabase Dashboard → SQL Editor**:

```sql
-- products
CREATE TABLE products (
  id          uuid primary key default gen_random_uuid(),
  name        text not null,
  description text,
  price       numeric(6,2) not null,
  category    text not null,
  available   boolean default true,
  sort_order  int default 0
);

-- orders
CREATE TABLE orders (
  id               uuid primary key default gen_random_uuid(),
  customer_name    text not null,
  customer_email   text not null,
  pickup_time      text not null,
  notes            text,
  status           text default 'pending',
  almost_ready_at  timestamptz,
  ready_at         timestamptz,
  total            numeric(8,2) not null,
  created_at       timestamptz default now(),
  customer_token   text not null
);

-- order_items
CREATE TABLE order_items (
  id           uuid primary key default gen_random_uuid(),
  order_id     uuid references orders(id) on delete cascade,
  product_id   uuid references products(id),
  product_name text not null,
  unit_price   numeric(6,2) not null,
  quantity     int not null
);

-- messages
CREATE TABLE messages (
  id         uuid primary key default gen_random_uuid(),
  order_id   uuid references orders(id) on delete cascade,
  sender     text not null,
  body       text not null,
  read       boolean default false,
  created_at timestamptz default now()
);
```

### 2. Enable Realtime

Supabase Realtime must be enabled per table. Two options:

**Option A — Dashboard UI:**
1. Go to **Supabase Dashboard → Database → Replication**.
2. Under **"supabase_realtime"**, enable the toggle for:
   - `orders`
   - `messages`

**Option B — SQL:**
```sql
ALTER PUBLICATION supabase_realtime ADD TABLE orders;
ALTER PUBLICATION supabase_realtime ADD TABLE messages;
```

> The frontend subscribes to these tables via `supabase.channel(...)` to receive live order status and message updates.

---

## Running Locally

```bash
# 1. Install dependencies
npm install

# 2. Create .env.local with the four variables above

# 3. Run the dev server
npm run dev
```

API available at `http://localhost:3000/api/...`

---

## Seeding Products

With `.env.local` populated:

```bash
npm run seed
```

Drops all existing products and inserts the full Pops menu. Safe to re-run at any time.

---

## Deploying to Vercel

1. Push to GitHub.
2. Import the repo in **Vercel Dashboard → Add New Project**.
3. Add all four environment variables under **Settings → Environment Variables**.
4. Deploy.

Or via CLI:
```bash
npx vercel
```

---

## Project Structure

```
app/
  api/
    products/
      route.ts              GET /api/products
      [id]/route.ts         PATCH /api/products/[id]
    orders/
      route.ts              GET /api/orders, POST /api/orders
      [id]/
        route.ts            GET /api/orders/[id]
        status/route.ts     PATCH /api/orders/[id]/status
        messages/
          route.ts          GET/POST /api/orders/[id]/messages
          read/route.ts     PATCH /api/orders/[id]/messages/read
lib/
  supabase.ts               Supabase clients (public + service-role)
  types.ts                  TypeScript types + DB schema
  auth.ts                   Admin + customer token auth helpers
scripts/
  seed.ts                   Product seed script
```

---

## Auth Summary

| Route type | Header required                      |
|------------|--------------------------------------|
| Admin      | `x-admin-password: <ADMIN_PASSWORD>` |
| Customer   | `x-customer-token: <customer_token>` |
| Public     | None                                 |

`customer_token` is a UUID returned in the `POST /api/orders` response. The customer must store it client-side to access or message their own order.
