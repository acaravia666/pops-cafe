"use client"

import React, { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { useCart } from '@/lib/cart-context'
import { createOrder } from '@/lib/api-client'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { X, Minus, Plus, ShoppingBag } from 'lucide-react'
import { addMinutes, roundToNearestMinutes, format, isBefore } from 'date-fns'

interface CartDrawerProps {
  isOpen: boolean
  onClose: () => void
}

export default function CartDrawer({ isOpen, onClose }: CartDrawerProps) {
  const { items, updateQuantity, totalAmount, clearCart } = useCart()
  const router = useRouter()
  
  const [step, setStep] = useState<'cart' | 'checkout'>('cart')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  // Form State
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [pickupTime, setPickupTime] = useState('')
  const [notes, setNotes] = useState('')

  const [timeSlots, setTimeSlots] = useState<string[]>([])

  useEffect(() => {
    if (isOpen) {
      // Generate 15 min slots from now + 15 mins up to 2 hours
      const slots: string[] = []
      let currentTime = roundToNearestMinutes(addMinutes(new Date(), 15), { nearestTo: 15 })
      const maxTime = addMinutes(new Date(), 120)
      
      while (isBefore(currentTime, maxTime) || currentTime.getTime() === maxTime.getTime()) {
        slots.push(format(currentTime, 'HH:mm'))
        currentTime = addMinutes(currentTime, 15)
      }
      setTimeSlots(slots)
      if (slots.length > 0) setPickupTime(slots[0])
    } else {
      setTimeout(() => setStep('cart'), 300) // Reset to cart when closed
      setError('')
    }
  }, [isOpen])

  if (!isOpen) return null

  const handleCheckout = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!name || !email || !pickupTime) {
      setError('Por favor llena los campos requeridos')
      return
    }

    setLoading(true)
    setError('')

    try {
      const order = await createOrder({
        customer_name: name,
        customer_email: email,
        pickup_time: pickupTime,
        notes,
        items: items.map(i => ({ product_id: i.product_id, quantity: i.quantity }))
      })

      const stored = localStorage.getItem('pops_active_orders')
      const activeOrders = stored ? JSON.parse(stored) : []
      activeOrders.push({
        id: order.id,
        token: order.customer_token,
        time: Date.now()
      })
      localStorage.setItem('pops_active_orders', JSON.stringify(activeOrders))
      
      localStorage.setItem('x-customer-token', order.customer_token)
      clearCart()
      router.push(`/order/${order.id}`)
    } catch (err: any) {
      setError(err.message || 'Error al procesar la orden')
      setLoading(false)
    }
  }

  return (
    <>
      <div 
        className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-sm transition-opacity" 
        onClick={onClose}
      />
      
      <div className="fixed inset-y-0 right-0 z-50 flex w-full max-w-md flex-col bg-white shadow-2xl transition-transform sm:rounded-l-3xl">
        <div className="flex items-center justify-between border-b px-6 py-4">
          <h2 className="font-display text-2xl text-brand-purple">
            {step === 'cart' ? 'Tu Pedido' : 'Detalles de Entrega'}
          </h2>
          <Button variant="ghost" size="icon" onClick={onClose} className="rounded-full">
            <X className="h-6 w-6 text-slate-500" />
          </Button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-6">
          {items.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center text-center">
              <div className="mb-4 flex h-20 w-20 items-center justify-center rounded-full bg-brand-bg">
                <ShoppingBag className="h-10 w-10 text-brand-purple opacity-50" />
              </div>
              <p className="text-lg font-medium text-slate-600">Tu carrito está vacío</p>
              <p className="mt-2 text-sm text-slate-500">Agrega unos postres para empezar</p>
              <Button className="mt-8" onClick={onClose}>Volver al menú</Button>
            </div>
          ) : step === 'cart' ? (
            <div className="flex flex-col space-y-6">
              {items.map(item => (
                <div key={item.product_id} className="flex items-center justify-between border-b pb-4 last:border-0">
                  <div className="flex-1 pr-4">
                    <p className="font-medium text-slate-800 line-clamp-1">{item.name}</p>
                    <p className="font-display text-brand-coral">${(item.price * item.quantity).toFixed(2)}</p>
                  </div>
                  <div className="flex items-center rounded-2xl bg-brand-bg p-1">
                    <Button 
                      variant="ghost" 
                      size="icon" 
                      className="h-8 w-8 rounded-xl bg-white shadow-sm"
                      onClick={() => updateQuantity(item.product_id, item.quantity - 1)}
                    >
                      <Minus className="h-4 w-4" />
                    </Button>
                    <span className="w-8 text-center font-medium leading-none">{item.quantity}</span>
                    <Button 
                      variant="ghost" 
                      size="icon" 
                      className="h-8 w-8 rounded-xl bg-white shadow-sm"
                      onClick={() => updateQuantity(item.product_id, item.quantity + 1)}
                    >
                      <Plus className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              ))}
              
              <div className="rounded-2xl bg-brand-bg p-4 mt-8">
                <div className="flex justify-between font-display text-xl text-brand-purple">
                  <span>Total</span>
                  <span>${totalAmount.toFixed(2)}</span>
                </div>
              </div>
            </div>
          ) : (
            <form id="checkout-form" onSubmit={handleCheckout} className="flex flex-col space-y-4">
              <div>
                <label className="mb-1 block text-sm font-medium text-slate-700">Nombre *</label>
                <Input 
                  required 
                  value={name} 
                  onChange={e => setName(e.target.value)} 
                  placeholder="Ej. Ana Torres" 
                />
              </div>
              <div>
                <label className="mb-1 block text-sm font-medium text-slate-700">Email *</label>
                <Input 
                  required 
                  type="email" 
                  value={email} 
                  onChange={e => setEmail(e.target.value)} 
                  placeholder="ej. ana@email.com" 
                />
              </div>
              <div>
                <label className="mb-1 block text-sm font-medium text-slate-700">Hora de entrega * (Aprox)</label>
                <select
                  className="flex h-12 w-full rounded-[20px] border-2 border-transparent bg-brand-bg/50 px-4 py-2 text-sm focus-visible:outline-none focus-visible:border-brand-purple focus-visible:bg-white transition-colors"
                  value={pickupTime}
                  onChange={e => setPickupTime(e.target.value)}
                  required
                >
                  {timeSlots.map(slot => (
                    <option key={slot} value={slot}>{slot}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-sm font-medium text-slate-700">Notas (Opcional)</label>
                <textarea
                  className="flex min-h-[100px] w-full rounded-[20px] border-2 border-transparent bg-brand-bg/50 px-4 py-3 text-sm placeholder:text-slate-400 focus-visible:outline-none focus-visible:border-brand-purple focus-visible:bg-white resize-none transition-colors"
                  value={notes}
                  onChange={e => setNotes(e.target.value)}
                  placeholder="Ej. Sin nueces, por favor..."
                />
              </div>
              
              {error && <p className="text-sm font-medium text-brand-coral">{error}</p>}
            </form>
          )}
        </div>

        {items.length > 0 && (
          <div className="border-t p-6 pb-safe bg-white">
            {step === 'cart' ? (
              <Button size="lg" className="w-full text-lg shadow-md" onClick={() => setStep('checkout')}>
                Continuar al Pago
              </Button>
            ) : (
              <div className="flex gap-3">
                <Button variant="ghost" size="lg" onClick={() => setStep('cart')}>
                  Atrás
                </Button>
                <Button 
                  type="submit" 
                  form="checkout-form"
                  size="lg" 
                  className="flex-1 shadow-md" 
                  isLoading={loading}
                >
                  Confirmar - ${totalAmount.toFixed(2)}
                </Button>
              </div>
            )}
          </div>
        )}
      </div>
    </>
  )
}
