import { NextRequest, NextResponse } from 'next/server'
import { supabaseAdmin } from '@/lib/supabase'
import { isAdmin, adminRequired } from '@/lib/auth'

/**
 * PATCH /api/orders/[id]/messages/read
 * Marks all customer messages on an order as read.
 * Admin only — requires x-admin-password header.
 */
export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
): Promise<NextResponse> {
  if (!isAdmin(req)) return adminRequired()

  const { id } = await params

  // Confirm the order exists first
  const { data: order, error: orderError } = await supabaseAdmin
    .from('orders')
    .select('id')
    .eq('id', id)
    .single()

  if (orderError || !order) {
    return NextResponse.json({ error: 'Order not found' }, { status: 404 })
  }

  const { data, error } = await supabaseAdmin
    .from('messages')
    .update({ read: true } as Parameters<ReturnType<typeof supabaseAdmin.from>['update']>[0])
    .eq('order_id', id)
    .eq('sender', 'customer')
    .select()

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }

  return NextResponse.json({ updated: (data as unknown[]).length, messages: data })
}
