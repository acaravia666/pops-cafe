import { NextRequest, NextResponse } from 'next/server'
import { supabaseAdmin } from '@/lib/supabase'
import { isAdmin, adminRequired } from '@/lib/auth'

/**
 * PATCH /api/products/[id]
 * Toggles the `available` field on a product.
 * Body: { "available": true | false }
 * Admin only — requires x-admin-password header.
 */
export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
): Promise<NextResponse> {
  if (!isAdmin(req)) return adminRequired()

  const { id } = await params

  let body: { available?: boolean }
  try {
    body = await req.json()
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 })
  }

  if (typeof body.available !== 'boolean') {
    return NextResponse.json({ error: '`available` (boolean) is required' }, { status: 400 })
  }

  const { data, error } = await supabaseAdmin
    .from('products')
    .update({ available: body.available })
    .eq('id', id)
    .select()
    .single()

  if (error) {
    if (error.code === 'PGRST116') {
      return NextResponse.json({ error: 'Product not found' }, { status: 404 })
    }
    return NextResponse.json({ error: error.message }, { status: 500 })
  }

  return NextResponse.json(data)
}
