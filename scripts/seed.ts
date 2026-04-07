/**
 * Seed script — drops and recreates all products.
 *
 * Usage:
 *   npm run seed
 *   # or directly:
 *   npx ts-node --project tsconfig.seed.json scripts/seed.ts
 *
 * Requires NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in env.
 */

import { createClient } from '@supabase/supabase-js'

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY

if (!supabaseUrl || !supabaseServiceKey) {
  console.error('Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY env vars.')
  process.exit(1)
}

const supabase = createClient(supabaseUrl, supabaseServiceKey)

interface ProductSeed {
  name: string
  description?: string
  price: number
  category: string
  available: boolean
  sort_order: number
}

const products: ProductSeed[] = [
  // --- Crepes de sal ---
  { name: 'Pollo', price: 5.50, category: 'crepes_sal', available: true, sort_order: 10 },
  { name: 'Jamón + Queso', price: 4.00, category: 'crepes_sal', available: true, sort_order: 11 },
  { name: 'Jamón + Queso + Toppings', price: 4.90, category: 'crepes_sal', available: true, sort_order: 12 },
  { name: 'Pizza Crepe', price: 4.80, category: 'crepes_sal', available: true, sort_order: 13 },

  // --- Crepes de dulce ---
  { name: 'Nutella', price: 3.00, category: 'crepes_dulce', available: true, sort_order: 20 },
  { name: 'Nutella + almendras', price: 3.60, category: 'crepes_dulce', available: true, sort_order: 21 },
  { name: 'Nutella + banana o fresas', price: 3.80, category: 'crepes_dulce', available: true, sort_order: 22 },
  { name: 'Nutella + banana + fresas', price: 3.95, category: 'crepes_dulce', available: true, sort_order: 23 },
  { name: 'Nutella + fresas + arándanos + almendras', price: 4.50, category: 'crepes_dulce', available: true, sort_order: 24 },
  { name: 'Nutella + banana + frutos rojos', price: 4.20, category: 'crepes_dulce', available: true, sort_order: 25 },
  { name: 'Nutella + banana + galletas Oreo', price: 4.20, category: 'crepes_dulce', available: true, sort_order: 26 },
  { name: 'Manjar + banana o fresas', price: 3.20, category: 'crepes_dulce', available: true, sort_order: 27 },
  { name: 'Manjar + banana + fresas', price: 3.40, category: 'crepes_dulce', available: true, sort_order: 28 },
  { name: 'Manjar + banana + nueces', price: 3.80, category: 'crepes_dulce', available: true, sort_order: 29 },

  // --- Especiales ---
  { name: 'Apple Pie', price: 4.60, category: 'especiales', available: true, sort_order: 30 },
  { name: "Reese's", price: 4.50, category: 'especiales', available: true, sort_order: 31 },
  { name: 'Cream Cheese & Berries', price: 4.20, category: 'especiales', available: true, sort_order: 32 },

  // --- Cafés calientes ---
  { name: 'Espresso doble', price: 2.00, category: 'cafes_calientes', available: true, sort_order: 40 },
  { name: 'Americano', price: 2.00, category: 'cafes_calientes', available: true, sort_order: 41 },
  { name: 'Cappuccino', price: 2.80, category: 'cafes_calientes', available: true, sort_order: 42 },
  { name: 'Macaccino', price: 3.00, category: 'cafes_calientes', available: true, sort_order: 43 },
  { name: 'Macchiato', price: 2.00, category: 'cafes_calientes', available: true, sort_order: 44 },
  { name: 'Flat White', price: 3.00, category: 'cafes_calientes', available: true, sort_order: 45 },
  { name: 'Latte de sabores', price: 3.20, category: 'cafes_calientes', available: true, sort_order: 46 },

  // --- Cafés fríos ---
  { name: 'Iced coffee', price: 2.30, category: 'cafes_frios', available: true, sort_order: 50 },
  { name: 'Latte', price: 2.70, category: 'cafes_frios', available: true, sort_order: 51 },
  { name: 'Latte de vainilla', price: 3.20, category: 'cafes_frios', available: true, sort_order: 52 },
  { name: 'Latte de avellana', price: 3.20, category: 'cafes_frios', available: true, sort_order: 53 },
  { name: 'Iced mocca', price: 3.20, category: 'cafes_frios', available: true, sort_order: 54 },
  { name: 'Salted caramel latte', price: 3.20, category: 'cafes_frios', available: true, sort_order: 55 },
  { name: 'Affogato', price: 3.50, category: 'cafes_frios', available: true, sort_order: 56 },

  // --- Otros ---
  { name: 'Té', price: 2.00, category: 'otros', available: true, sort_order: 60 },
  { name: 'Milkshake', price: 3.20, category: 'otros', available: true, sort_order: 61 },
  { name: 'Milkshake Oreo', price: 3.50, category: 'otros', available: true, sort_order: 62 },
  { name: 'Chocomilk', price: 2.50, category: 'otros', available: true, sort_order: 63 },
  { name: 'Agua sin gas', price: 1.20, category: 'otros', available: true, sort_order: 64 },
  { name: 'Agua con gas', price: 1.50, category: 'otros', available: true, sort_order: 65 },
  { name: 'Cerveza Club', price: 3.00, category: 'otros', available: true, sort_order: 66 },

  // --- Galletas ---
  { name: 'Galleta pequeña', price: 1.00, category: 'galletas', available: true, sort_order: 70 },
  { name: 'Galleta grande', price: 2.50, category: 'galletas', available: true, sort_order: 71 },
  { name: 'Cookie Sandwich', price: 3.20, category: 'galletas', available: true, sort_order: 72 },

  // --- Mini Cakes ---
  { name: 'Mini Cake chocolate', price: 4.00, category: 'mini_cakes', available: true, sort_order: 80 },
  { name: 'Mini Cake 3 leches', price: 4.00, category: 'mini_cakes', available: true, sort_order: 81 },
  { name: 'Mini Cake lemon curd', price: 4.00, category: 'mini_cakes', available: true, sort_order: 82 },

  // --- Cake Pops ---
  { name: 'Cake pop', price: 1.50, category: 'cake_pops', available: true, sort_order: 90 },
]

async function seed() {
  console.log('Deleting existing products...')
  const { error: deleteError } = await supabase.from('products').delete().neq('id', '00000000-0000-0000-0000-000000000000')
  if (deleteError) {
    console.error('Failed to delete products:', deleteError.message)
    process.exit(1)
  }

  console.log(`Inserting ${products.length} products...`)
  const { data, error: insertError } = await supabase
    .from('products')
    .insert(products)
    .select()

  if (insertError) {
    console.error('Failed to insert products:', insertError.message)
    process.exit(1)
  }

  console.log(`Seeded ${data?.length ?? 0} products successfully.`)
}

seed()
