import { NextRequest, NextResponse } from 'next/server'
import { supabaseAdmin } from '@/lib/supabase'
import { isAdmin, isValidCustomerToken, tokenRequired } from '@/lib/auth'
import type { PostMessageBody } from '@/lib/types'

/** Fetch the order's customer_token for auth checks — returns null if not found. */
async function getOrderToken(orderId: string): Promise<string | null> {
  const { data } = await supabaseAdmin
    .from('orders')
    .select('customer_token')
    .eq('id', orderId)
    .single()
  return (data as { customer_token: string } | null)?.customer_token ?? null
}

/**
 * GET /api/orders/[id]/messages
 * Returns all messages for an order, sorted oldest-first.
 *
 * Auth: admin (x-admin-password) OR customer (x-customer-token).
 */
export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
): Promise<NextResponse> {
  const { id } = await params

  const storedToken = await getOrderToken(id)
  if (storedToken === null) {
    return NextResponse.json({ error: 'Order not found' }, { status: 404 })
  }

  if (!isAdmin(req) && !isValidCustomerToken(req, storedToken)) {
    return tokenRequired()
  }

  const { data, error } = await supabaseAdmin
    .from('messages')
    .select('*')
    .eq('order_id', id)
    .order('created_at', { ascending: true })

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }

  return NextResponse.json(data)
}

/**
 * POST /api/orders/[id]/messages
 * Posts a new message on an order.
 * Body: { "sender": "customer" | "staff", "body": string }
 *
 * Auth:
 *   - sender = "customer" → x-customer-token required
 *   - sender = "staff"    → x-admin-password required
 */
export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
): Promise<NextResponse> {
  const { id } = await params

  let body: PostMessageBody
  try {
    body = await req.json()
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 })
  }

  if (!body.sender || !['customer', 'staff'].includes(body.sender)) {
    return NextResponse.json(
      { error: '`sender` must be "customer" or "staff"' },
      { status: 400 }
    )
  }
  if (!body.body?.trim()) {
    return NextResponse.json({ error: '`body` is required' }, { status: 400 })
  }

  const storedToken = await getOrderToken(id)
  if (storedToken === null) {
    return NextResponse.json({ error: 'Order not found' }, { status: 404 })
  }

  if (body.sender === 'staff') {
    if (!isAdmin(req)) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }
  } else {
    // sender = 'customer'
    if (!isValidCustomerToken(req, storedToken)) {
      return tokenRequired()
    }
  }

  const { data, error } = await supabaseAdmin
    .from('messages')
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    .insert({ order_id: id, sender: body.sender, body: body.body.trim() } as any)
    .select()
    .single()

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }

  return NextResponse.json(data, { status: 201 })
}
