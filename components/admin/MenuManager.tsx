"use client"

import React, { useState, useEffect } from 'react'
import { toggleProductAvailability } from '@/lib/api-client'
import { Product, Category } from '@/lib/types'
import { Card } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Badge } from '@/components/ui/Badge'
import { UtensilsCrossed, Settings2, Coffee, Check, X } from 'lucide-react'

// Same order as Customer view for consistency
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

export default function MenuManager({ password }: { password: string }) {
  const [products, setProducts] = useState<Product[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetch('/api/products?all=true')
      .then(res => res.json())
      .then(data => {
        setProducts(data || [])
        setLoading(false)
      })
      .catch(err => {
        console.error("Failed to load products for admin", err)
        setLoading(false)
      })
  }, [])

  const toggleStatus = async (product: Product) => {
    try {
      const updated = await toggleProductAvailability(product.id, !product.available, password)
      // Optimistic or real update
      setProducts(prev => prev.map(p => p.id === product.id ? { ...p, available: updated.available } : p))
    } catch (e) {
      console.error(e)
    }
  }

  if (loading) {
    return (
      <div className="flex flex-col h-64 items-center justify-center space-y-4">
        <div className="h-10 w-10 animate-spin rounded-full border-4 border-brand-purple border-t-transparent" />
        <p className="text-slate-500 font-medium">Cargando menú...</p>
      </div>
    )
  }

  const grouped = CATEGORY_ORDER.map(cat => ({
    cat,
    label: CATEGORY_LABELS[cat],
    items: products.filter(p => p.category === cat).sort((a, b) => a.sort_order - b.sort_order)
  })).filter(g => g.items.length > 0)

  return (
    <div className="max-w-5xl mx-auto pb-12 animate-fade-in">
      <div className="mb-8 flex items-center gap-3 bg-white p-6 rounded-2xl shadow-sm border border-slate-100">
        <div className="bg-brand-purple/10 p-3 rounded-xl">
          <Settings2 className="w-6 h-6 text-brand-purple" />
        </div>
        <div>
          <h2 className="font-display text-2xl text-slate-800">Disponibilidad del Menú</h2>
          <p className="text-slate-500 text-sm mt-1">Activa o desactiva productos temporalmente cuando no haya stock.</p>
        </div>
      </div>

      <div className="space-y-8">
        {grouped.map(group => (
          <section key={group.cat} className="space-y-4">
            <h3 className="font-display text-xl text-slate-700 flex items-center gap-2 border-b pb-2">
              {group.cat.includes('cafe') ? <Coffee className="w-5 h-5 text-slate-400" /> : <UtensilsCrossed className="w-5 h-5 text-slate-400" />}
              {group.label}
            </h3>
            
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {group.items.map(product => (
                <Card 
                  key={product.id} 
                  className={`p-4 transition-all duration-300 border-2 ${
                    product.available 
                      ? 'border-transparent hover:border-slate-200 bg-white' 
                      : 'border-brand-coral/20 bg-slate-50 opacity-75'
                  }`}
                >
                  <div className="flex justify-between items-start mb-4">
                    <div>
                      <h4 className={`font-medium ${product.available ? 'text-slate-800' : 'text-slate-500 line-through'}`}>
                        {product.name}
                      </h4>
                      <p className="text-sm font-semibold text-brand-purple mt-1">${product.price.toFixed(2)}</p>
                    </div>
                    {product.available ? (
                      <Badge variant="success" className="bg-green-100 text-green-700 border-green-200">Disp.</Badge>
                    ) : (
                      <Badge variant="destructive" className="bg-red-100 text-red-700 border-red-200">Agotado</Badge>
                    )}
                  </div>

                  <Button 
                    variant={product.available ? 'outline' : 'primary'} 
                    size="sm"
                    className={`w-full justify-center gap-2 shadow-sm ${!product.available ? 'bg-brand-coral hover:bg-red-500 border-brand-coral' : ''}`}
                    onClick={() => toggleStatus(product)}
                  >
                    {!product.available ? <Check className="w-4 h-4" /> : <X className="w-4 h-4" />}
                    {product.available ? 'Desactivar' : 'Reactivar'}
                  </Button>
                </Card>
              ))}
            </div>
          </section>
        ))}

        {products.length === 0 && (
          <div className="p-12 text-center bg-white rounded-2xl border border-dashed border-slate-300">
            <div className="text-4xl mb-3">👻</div>
            <p className="text-slate-500 text-lg font-medium">No hay productos en la base de datos.</p>
          </div>
        )}
      </div>
    </div>
  )
}

