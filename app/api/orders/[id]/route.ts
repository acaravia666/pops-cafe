import { NextRequest, NextResponse } from 'next/server'
import { supabaseAdmin } from '@/lib/supabase'
import { isAdmin, isValidCustomerToken, tokenRequired } from '@/lib/auth'

/**
 * GET /api/orders/[id]
 * Returns a single order with its items and messages.
 *
 * Auth: admin (x-admin-password) OR customer (x-customer-token matching the order).
 */
export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
): Promise<NextResponse> {
  const { id } = await params

  const { data: order, error } = await supabaseAdmin
    .from('orders')
    .select('*, order_items(*), messages(*)')
    .eq('id', id)
    .single()

  if (error) {
    if (error.code === 'PGRST116') {
      return NextResponse.json({ error: 'Order not found' }, { status: 404 })
    }
    return NextResponse.json({ error: error.message }, { status: 500 })
  }

  const orderRow = order as { customer_token: string; [key: string]: unknown }

  // Auth: allow admin or the customer who owns this order
  if (!isAdmin(req) && !isValidCustomerToken(req, orderRow.customer_token)) {
    return tokenRequired()
  }

  return NextResponse.json(order)
}
