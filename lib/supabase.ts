import { createClient } from '@supabase/supabase-js'

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY!

// Public client — used for reads that don't need elevated permissions
export const supabase = createClient(supabaseUrl, supabaseAnonKey)

// Service-role client — bypasses RLS; use only in admin/server routes
// Fallback to anon key on client side to prevent crash
export const supabaseAdmin = createClient(
  supabaseUrl, 
  supabaseServiceKey || supabaseAnonKey
)
