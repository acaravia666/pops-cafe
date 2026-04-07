"use client"

import React, { useEffect, useState } from 'react'
import { getProducts, getOrder } from '@/lib/api-client'
import { Product, Category } from '@/lib/types'
import { Card } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { CartProvider, useCart } from '@/lib/cart-context'
import CartDrawer from './CartDrawer'
import { Plus } from 'lucide-react'

// Sort categories according to the instructions
const CATEGORY_ORDER: Category[] = [
  'crepes_sal',
  'crepes_dulce',
  'especiales',
  'cafes_calientes',
  'cafes_frios',
  'otros',
  'galletas',
  'mini_cakes',
  'cake_pops'
]

const CATEGORY_LABELS: Record<Category, string> = {
  crepes_sal: 'Crepes de sal',
  crepes_dulce: 'Crepes de dulce',
  especiales: 'Especiales',
  cafes_calientes: 'Cafés calientes',
  cafes_frios: 'Cafés fríos',
  otros: 'Otros',
  galletas: 'Galletas',
  mini_cakes: 'Mini Cakes',
  cake_pops: 'Cake Pops'
}

function MenuList() {
  const [products, setProducts] = useState<Product[]>([])
  const [loading, setLoading] = useState(true)
  const [isCartOpen, setIsCartOpen] = useState(false)
  const [activeOrders, setActiveOrders] = useState<{ id: string, token: string, time: number, status?: string }[]>([])
  const { addItem, totalItems, totalAmount } = useCart()

  useEffect(() => {
    // Check for active orders
    const fetchOrders = async () => {
      try {
        const stored = localStorage.getItem('pops_active_orders')
        if (stored) {
          const parsed = JSON.parse(stored)
          // Keep orders from the last 2 hours
          const recent = parsed.filter((o: any) => Date.now() - o.time < 2 * 60 * 60 * 1000)
          
          if (recent.length > 0) {
            const withStatus = await Promise.all(recent.map(async (o: any) => {
              try {
                const data = await getOrder(o.id, o.token)
                return { ...o, status: data.status }
              } catch(e) {
                return o
              }
            }))
            setActiveOrders(withStatus)
          } else {
            setActiveOrders([])
          }

          if (recent.length !== parsed.length) {
            localStorage.setItem('pops_active_orders', JSON.stringify(recent))
          }
        }
      } catch(e) { console.error(e) }
    }
    fetchOrders()

    getProducts().then(data => {
      setProducts(data || [])
      setLoading(false)
    }).catch(err => {
      console.error(err)
      setLoading(false)
    })
  }, [])

  const dismissOrder = (id: string) => {
    const updated = activeOrders.filter(o => o.id !== id)
    setActiveOrders(updated)
    try {
      localStorage.setItem('pops_active_orders', JSON.stringify(updated.map(({ status, ...rest }) => rest)))
    } catch(e) {}
  }

  if (loading) {
    return (
      <div className="flex h-screen items-center justify-center bg-brand-bg">
        <div className="h-10 w-10 animate-pulse rounded-full bg-brand-coral" />
      </div>
    )
  }

  // Group by category based on sort order
  const groupedProducts = CATEGORY_ORDER.map(cat => ({
    category: cat,
    label: CATEGORY_LABELS[cat],
    items: products.filter(p => p.category === cat && p.available).sort((a, b) => a.sort_order - b.sort_order)
  })).filter(g => g.items.length > 0)

  return (
    <div className="min-h-screen bg-brand-bg pb-32 pt-8">
      {/* Active Orders Banner */}
      {activeOrders.length > 0 && (
        <div className="mx-auto max-w-2xl px-4 mb-6 space-y-3">
          {activeOrders.map((order, index) => {
            const isDelivered = order.status === 'delivered'
            return (
              <div key={order.id} className={`flex items-center justify-between rounded-2xl border p-4 shadow-sm animate-fade-in ${
                isDelivered ? 'bg-green-50 border-green-200' : 'bg-brand-purple/10 border-brand-purple/20'
              }`}>
                <div className={`flex items-center gap-3 ${isDelivered ? 'text-green-700' : 'text-brand-purple'}`}>
                  <span className="text-xl">{isDelivered ? '✅' : '📍'}</span>
                  <span className="font-medium">
                    {isDelivered ? 'Pedido Completado' : (activeOrders.length === 1 ? 'Pedido en curso' : `Pedido en curso #${index + 1}`)}
                  </span>
                </div>
                {isDelivered ? (
                  <button 
                    onClick={() => dismissOrder(order.id)}
                    className="px-4 py-2 font-semibold text-sm bg-green-600 text-white rounded-full shadow-sm hover:bg-green-700 transition"
                  >
                    Gracias
                  </button>
                ) : (
                  <a 
                    href={`/order/${order.id}`}
                    className="px-4 py-2 font-semibold text-sm bg-brand-purple text-white rounded-full shadow-sm hover:bg-purple-700 transition"
                  >
                    VER ESTADO
                  </a>
                )}
              </div>
            )
          })}
        </div>
      )}

      <div className="mx-auto max-w-2xl px-4">
        {/* Header */}
        <header className="mb-10 flex flex-col items-center text-center">
          <img src="/logo.png" alt="Pops Café Logo" className="mb-4 max-h-32 w-auto object-contain drop-shadow" />
          <h1 className="font-display text-4xl text-brand-purple drop-shadow-sm">Pops Café</h1>
          <p className="mt-2 text-slate-600">Postres y café para alegrar tu día 💙</p>
        </header>

        {/* Menu Sections */}
        <div className="flex flex-col gap-10">
          {groupedProducts.map(group => (
            <section key={group.category}>
              <h2 className="mb-4 font-display text-2xl text-slate-800">{group.label}</h2>
              <div className="grid gap-4">
                {group.items.map(product => (
                  <Card key={product.id} className="flex flex-col justify-between p-4 sm:flex-row sm:items-center">
                    <div className="mb-4 sm:mb-0 sm:pr-4">
                      <h3 className="font-display text-lg text-brand-purple">{product.name}</h3>
                      {product.description && (
                        <p className="mt-1 text-sm text-slate-500 line-clamp-2">{product.description}</p>
                      )}
                      <p className="mt-2 text-base font-semibold text-brand-coral">${product.price.toFixed(2)}</p>
                    </div>
                    <Button 
                      variant="outline" 
                      onClick={() => addItem({ product_id: product.id, name: product.name, price: product.price, quantity: 1 })}
                      className="w-full sm:w-auto hover:bg-brand-purple hover:text-white"
                    >
                      <Plus className="mr-2 h-4 w-4" /> Agregar
                    </Button>
                  </Card>
                ))}
              </div>
            </section>
          ))}
        </div>
      </div>

      {/* Sticky Bottom Cart Bar */}
      {totalItems > 0 && (
        <div className="fixed bottom-0 left-0 right-0 z-40 bg-white/80 p-4 backdrop-blur-md border-t shadow-lg safe-area-pb">
          <div className="mx-auto flex max-w-2xl items-center justify-between">
            <div>
              <p className="text-sm font-medium text-slate-500">{totalItems} {totalItems === 1 ? 'producto' : 'productos'}</p>
              <p className="font-display text-xl text-brand-purple">${totalAmount.toFixed(2)}</p>
            </div>
            <Button size="lg" onClick={() => setIsCartOpen(true)} className="px-8 shadow-md">
              Ver Pedido
            </Button>
          </div>
        </div>
      )}

      {/* Cart Drawer */}
      <CartDrawer isOpen={isCartOpen} onClose={() => setIsCartOpen(false)} />
    </div>
  )
}

export default function MenuClientPage() {
  return (
    <CartProvider>
      <MenuList />
    </CartProvider>
  )
}
