# Pops — API Reference

Base URL (local): `http://localhost:3000`  
Base URL (prod): `https://your-vercel-app.vercel.app`

All request/response bodies are JSON. All responses include `Content-Type: application/json`.

---

## Auth Headers

| Header              | Value                  | Required by              |
|---------------------|------------------------|--------------------------|
| `x-admin-password`  | Value of `ADMIN_PASSWORD` env var | Admin routes        |
| `x-customer-token`  | UUID returned at order creation   | Customer-specific routes |

---

## Products

### GET /api/products

Returns all products where `available = true`, sorted by `sort_order`.

**Auth:** None

**Response `200`:**
```json
[
  {
    "id": "uuid",
    "name": "Nutella",
    "description": null,
    "price": 3.00,
    "category": "crepes_dulce",
    "available": true,
    "sort_order": 20
  }
]
```

---

### PATCH /api/products/[id]

Toggles the `available` field on a product.

**Auth:** `x-admin-password`

**Request body:**
```json
{ "available": false }
```

**Response `200`** — updated product object.

**Errors:**
- `400` — missing or invalid `available` field
- `401` — missing or wrong admin password
- `404` — product not found

---

## Orders

### POST /api/orders

Creates a new order. Validates products server-side, calculates total, generates `customer_token`.

**Auth:** None

**Request body:**
```json
{
  "customer_name": "Ana Torres",
  "customer_email": "ana@email.com",
  "pickup_time": "15:30",
  "notes": "sin nueces por favor",
  "items": [
    { "product_id": "uuid", "quantity": 2 },
    { "product_id": "uuid", "quantity": 1 }
  ]
}
```

| Field           | Type     | Required | Notes                        |
|-----------------|----------|----------|------------------------------|
| customer_name   | string   | Yes      |                              |
| customer_email  | string   | Yes      |                              |
| pickup_time     | string   | Yes      | Free-form, e.g. `"15:30"`    |
| notes           | string   | No       |                              |
| items           | array    | Yes      | At least one item required   |
| items[].product_id | uuid  | Yes      | Must exist and be available  |
| items[].quantity   | int   | Yes      | Must be >= 1                 |

**Response `201`** — full order object including `customer_token` and `order_items`:
```json
{
  "id": "uuid",
  "customer_name": "Ana Torres",
  "customer_email": "ana@email.com",
  "pickup_time": "15:30",
  "notes": "sin nueces por favor",
  "status": "pending",
  "almost_ready_at": null,
  "ready_at": null,
  "total": 13.00,
  "created_at": "2024-01-01T15:00:00Z",
  "customer_token": "uuid",
  "order_items": [
    {
      "id": "uuid",
      "order_id": "uuid",
      "product_id": "uuid",
      "product_name": "Nutella",
      "unit_price": 3.00,
      "quantity": 2
    }
  ]
}
```

> **Important:** Store `customer_token` on the client. It's required for `GET /api/orders/[id]` and the messages endpoints. It is never returned again after this response.

**Errors:**
- `400` — missing fields, invalid items, products not found, products unavailable

---

### GET /api/orders

Returns all orders created today (UTC), with their `order_items`.

**Auth:** `x-admin-password`

**Response `200`:**
```json
[
  {
    "id": "uuid",
    "customer_name": "...",
    "status": "pending",
    "total": 13.00,
    "created_at": "...",
    "order_items": [ ... ]
  }
]
```

**Errors:**
- `401` — missing or wrong admin password

---

### GET /api/orders/[id]

Returns a single order with `order_items` and `messages`.

**Auth:** `x-admin-password` OR `x-customer-token` (matching this order)

**Response `200`:**
```json
{
  "id": "uuid",
  "customer_name": "Ana Torres",
  "customer_email": "ana@email.com",
  "pickup_time": "15:30",
  "notes": "sin nueces por favor",
  "status": "pending",
  "almost_ready_at": null,
  "ready_at": null,
  "total": 13.00,
  "created_at": "2024-01-01T15:00:00Z",
  "customer_token": "uuid",
  "order_items": [ ... ],
  "messages": [ ... ]
}
```

**Errors:**
- `403` — missing or wrong customer token (and not admin)
- `404` — order not found

---

### PATCH /api/orders/[id]/status

Updates order status. Side effects:
- `almost_ready` → sets `almost_ready_at = now()`
- `ready` → sets `ready_at = now()`

**Auth:** `x-admin-password`

**Request body:**
```json
{ "status": "almost_ready" }
```

Valid status values: `almost_ready` | `ready` | `delivered`

**Response `200`** — updated order object.

**Errors:**
- `400` — invalid status value
- `401` — missing or wrong admin password
- `404` — order not found

---

## Messages

### GET /api/orders/[id]/messages

Returns all messages for an order, sorted oldest-first.

**Auth:** `x-admin-password` OR `x-customer-token`

**Response `200`:**
```json
[
  {
    "id": "uuid",
    "order_id": "uuid",
    "sender": "customer",
    "body": "¿Pueden agregar más Nutella?",
    "read": false,
    "created_at": "2024-01-01T15:05:00Z"
  },
  {
    "id": "uuid",
    "order_id": "uuid",
    "sender": "staff",
    "body": "¡Por supuesto!",
    "read": true,
    "created_at": "2024-01-01T15:07:00Z"
  }
]
```

**Errors:**
- `403` — invalid token (and not admin)
- `404` — order not found

---

### POST /api/orders/[id]/messages

Posts a new message on an order.

**Auth:**
- `sender = "customer"` → `x-customer-token`
- `sender = "staff"` → `x-admin-password`

**Request body:**
```json
{
  "sender": "customer",
  "body": "¿Pueden agregar más Nutella?"
}
```

| Field  | Type   | Required | Values                  |
|--------|--------|----------|-------------------------|
| sender | string | Yes      | `"customer"` or `"staff"` |
| body   | string | Yes      | Non-empty string        |

**Response `201`** — created message object:
```json
{
  "id": "uuid",
  "order_id": "uuid",
  "sender": "customer",
  "body": "¿Pueden agregar más Nutella?",
  "read": false,
  "created_at": "2024-01-01T15:05:00Z"
}
```

**Errors:**
- `400` — missing/invalid sender or body
- `401` — sender is "staff" but admin password is wrong
- `403` — sender is "customer" but customer token is wrong
- `404` — order not found

---

### PATCH /api/orders/[id]/messages/read

Marks all **customer** messages on an order as `read = true`. Used by staff after viewing.

**Auth:** `x-admin-password`

**Request body:** None required.

**Response `200`:**
```json
{
  "updated": 2,
  "messages": [
    { "id": "uuid", "read": true, ... }
  ]
}
```

**Errors:**
- `401` — missing or wrong admin password
- `404` — order not found

---

## Realtime (Supabase)

Subscribe to live updates on the frontend using:

```ts
// Order status changes
supabase
  .channel('order-status')
  .on('postgres_changes', {
    event: 'UPDATE',
    schema: 'public',
    table: 'orders',
    filter: `id=eq.${orderId}`
  }, (payload) => { /* handle update */ })
  .subscribe()

// New messages
supabase
  .channel('order-messages')
  .on('postgres_changes', {
    event: 'INSERT',
    schema: 'public',
    table: 'messages',
    filter: `order_id=eq.${orderId}`
  }, (payload) => { /* handle new message */ })
  .subscribe()
```

Tables with Realtime enabled: `orders`, `messages`.

---

## Order Status Flow

```
pending → almost_ready → ready → delivered
```

| Status        | Meaning                         | Timestamp set        |
|---------------|---------------------------------|----------------------|
| `pending`     | Order received, being prepared  | —                    |
| `almost_ready`| Almost done, customer heads over | `almost_ready_at`   |
| `ready`       | Ready for pickup                | `ready_at`           |
| `delivered`   | Customer picked up              | —                    |

---

## Error Response Shape

All errors return:
```json
{ "error": "Human-readable error message" }
```
