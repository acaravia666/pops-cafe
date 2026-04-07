import { NextRequest, NextResponse } from 'next/server'
import { supabase } from '@/lib/supabase'

/**
 * GET /api/products
 * Returns products ordered by sort_order.
 * If ?all=true, returns both available and unavailable products. 
 * Otherwise, returns only available=true.
 */
export async function GET(req: NextRequest): Promise<NextResponse> {
  const url = new URL(req.url)
  const fetchAll = url.searchParams.get('all') === 'true'

  let query = supabase
    .from('products')
    .select('*')
    .order('sort_order', { ascending: true })

  if (!fetchAll) {
    query = query.eq('available', true)
  }

  const { data, error } = await query

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }

  return NextResponse.json(data)
}
