import { NextRequest, NextResponse } from 'next/server'
import { supabaseAdmin } from '@/lib/supabase'
import { isAdmin, adminRequired } from '@/lib/auth'
import type { OrderStatus, UpdateStatusBody } from '@/lib/types'

const VALID_STATUSES: OrderStatus[] = ['almost_ready', 'ready', 'delivered']

/**
 * PATCH /api/orders/[id]/status
 * Updates the status of an order.
 * Body: { "status": "almost_ready" | "ready" | "delivered" }
 *
 * Side effects:
 *   - almost_ready  → sets almost_ready_at = now()
 *   - ready         → sets ready_at = now()
 *
 * Admin only — requires x-admin-password header.
 */
export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
): Promise<NextResponse> {
  if (!isAdmin(req)) return adminRequired()

  const { id } = await params

  let body: UpdateStatusBody
  try {
    body = await req.json()
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 })
  }

  if (!VALID_STATUSES.includes(body.status)) {
    return NextResponse.json(
      { error: `\`status\` must be one of: ${VALID_STATUSES.join(', ')}` },
      { status: 400 }
    )
  }

  const now = new Date().toISOString()
  const update: Record<string, string | null> = { status: body.status }

  if (body.status === 'almost_ready') {
    update.almost_ready_at = now
  } else if (body.status === 'ready') {
    update.ready_at = now
  }

  const { data, error } = await supabaseAdmin
    .from('orders')
    .update(update as Parameters<ReturnType<typeof supabaseAdmin.from>['update']>[0])
    .eq('id', id)
    .select()
    .single()

  if (error) {
    if (error.code === 'PGRST116') {
      return NextResponse.json({ error: 'Order not found' }, { status: 404 })
    }
    return NextResponse.json({ error: error.message }, { status: 500 })
  }

  return NextResponse.json(data)
}
