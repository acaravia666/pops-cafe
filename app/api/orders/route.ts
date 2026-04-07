import { NextRequest, NextResponse } from 'next/server'
import { supabase, supabaseAdmin } from '@/lib/supabase'
import { isAdmin, adminRequired } from '@/lib/auth'
import type { CreateOrderBody, Product } from '@/lib/types'

/**
 * GET /api/orders
 * Returns all orders created today, with their items.
 * Admin only — requires x-admin-password header.
 */
export async function GET(req: NextRequest): Promise<NextResponse> {
  if (!isAdmin(req)) return adminRequired()

  // "Today" in UTC — from midnight to now
  const startOfDay = new Date()
  startOfDay.setUTCHours(0, 0, 0, 0)

  const { data, error } = await supabaseAdmin
    .from('orders')
    .select('*, order_items(*)')
    .gte('created_at', startOfDay.toISOString())
    .order('created_at', { ascending: true })

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }

  return NextResponse.json(data)
}

/**
 * POST /api/orders
 * Creates a new order.
 * Public — no auth required.
 *
 * Body:
 * {
 *   customer_name: string
 *   customer_email: string
 *   pickup_time: string       // e.g. "15:30"
 *   notes?: string
 *   items: { product_id: string; quantity: number }[]
 * }
 *
 * Server validates all products exist and are available, calculates total,
 * generates a customer_token, and inserts order + order_items atomically.
 */
export async function POST(req: NextRequest): Promise<NextResponse> {
  let body: CreateOrderBody
  try {
    body = await req.json()
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 })
  }

  // --- Basic validation ---
  const { customer_name, customer_email, pickup_time, notes, items } = body

  if (!customer_name?.trim()) {
    return NextResponse.json({ error: '`customer_name` is required' }, { status: 400 })
  }
  if (!customer_email?.trim()) {
    return NextResponse.json({ error: '`customer_email` is required' }, { status: 400 })
  }
  if (!pickup_time?.trim()) {
    return NextResponse.json({ error: '`pickup_time` is required' }, { status: 400 })
  }
  if (!Array.isArray(items) || items.length === 0) {
    return NextResponse.json({ error: '`items` must be a non-empty array' }, { status: 400 })
  }
  for (const item of items) {
    if (!item.product_id || typeof item.quantity !== 'number' || item.quantity < 1) {
      return NextResponse.json(
        { error: 'Each item must have a valid `product_id` and `quantity` >= 1' },
        { status: 400 }
      )
    }
  }

  // --- Fetch and validate products ---
  const productIds = items.map((i) => i.product_id)

  const { data: productsRaw, error: productError } = await supabase
    .from('products')
    .select('id, name, price, available')
    .in('id', productIds)

  if (productError) {
    return NextResponse.json({ error: productError.message }, { status: 500 })
  }

  const products = (productsRaw ?? []) as Pick<Product, 'id' | 'name' | 'price' | 'available'>[]

  // Check every requested product_id was found
  const foundIds = new Set(products.map((p) => p.id))
  const missingIds = productIds.filter((id) => !foundIds.has(id))
  if (missingIds.length > 0) {
    return NextResponse.json(
      { error: `Product(s) not found: ${missingIds.join(', ')}` },
      { status: 400 }
    )
  }

  // Check all products are available
  const unavailable = products.filter((p) => !p.available)
  if (unavailable.length > 0) {
    return NextResponse.json(
      { error: `Product(s) not available: ${unavailable.map((p) => p.name).join(', ')}` },
      { status: 400 }
    )
  }

  // --- Calculate total server-side ---
  const productMap = new Map(products.map((p) => [p.id, p]))
  let total = 0
  for (const item of items) {
    const product = productMap.get(item.product_id)!
    total += product.price * item.quantity
  }
  total = Math.round(total * 100) / 100 // round to 2 decimal places

  // --- Generate customer_token ---
  const customerToken = crypto.randomUUID()

  // --- Insert order ---
  const { data: order, error: orderError } = await supabaseAdmin
    .from('orders')
    .insert({
      customer_name: customer_name.trim(),
      customer_email: customer_email.trim(),
      pickup_time: pickup_time.trim(),
      notes: notes?.trim() ?? null,
      status: 'pending',
      total,
      customer_token: customerToken,
    })
    .select()
    .single()

  if (orderError) {
    return NextResponse.json({ error: orderError.message }, { status: 500 })
  }

  const insertedOrder = order as { id: string; [key: string]: unknown }

  // --- Insert order_items ---
  const orderItems = items.map((item) => {
    const product = productMap.get(item.product_id)!
    return {
      order_id: insertedOrder.id,
      product_id: item.product_id,
      product_name: product.name,
      unit_price: product.price,
      quantity: item.quantity,
    }
  })

  const { data: insertedItems, error: itemsError } = await supabaseAdmin
    .from('order_items')
    .insert(orderItems)
    .select()

  if (itemsError) {
    // Roll back the order if items fail
    await supabaseAdmin.from('orders').delete().eq('id', insertedOrder.id)
    return NextResponse.json({ error: itemsError.message }, { status: 500 })
  }

  return NextResponse.json({ ...insertedOrder, order_items: insertedItems }, { status: 201 })
}
