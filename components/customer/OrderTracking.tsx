"use client"

import React, { useEffect, useState } from 'react'
import { getOrder } from '@/lib/api-client'
import { Order, Message } from '@/lib/types'
import { supabase } from '@/lib/supabase'
import { Card } from '@/components/ui/Card'
import { differenceInSeconds, addSeconds, parseISO } from 'date-fns'
import OrderChat from './OrderChat'

interface OrderTrackingProps {
  orderId: string
}

export default function OrderTracking({ orderId }: OrderTrackingProps) {
  const [order, setOrder] = useState<(Order & { order_items: any[], messages: Message[] }) | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [timeLeft, setTimeLeft] = useState<number | null>(null)

  useEffect(() => {
    const stored = localStorage.getItem('pops_active_orders')
    const activeOrders = stored ? JSON.parse(stored) : []
    const orderInfo = activeOrders.find((o: any) => o.id === orderId)
    const token = orderInfo ? orderInfo.token : localStorage.getItem('x-customer-token')
    if (!token) {
      setError('Orden no encontrada')
      setLoading(false)
      return
    }

    // Initial Fetch
    getOrder(orderId, token)
      .then(data => {
        setOrder(data)
        setLoading(false)
        if (data.status === 'almost_ready' && data.almost_ready_at) {
          startCountdown(data.almost_ready_at)
        }
      })
      .catch(err => {
        console.error(err)
        setError('Orden no encontrada')
        setLoading(false)
      })

    // Realtime Subscription
    const subscription = supabase
      .channel(`order-status-${orderId}`)
      .on('postgres_changes', {
        event: 'UPDATE',
        schema: 'public',
        table: 'orders',
        filter: `id=eq.${orderId}`
      }, (payload) => {
        const updated = payload.new as Order
        setOrder(prev => prev ? { ...prev, ...updated } : prev)
        
        if (updated.status === 'almost_ready' && updated.almost_ready_at) {
          startCountdown(updated.almost_ready_at)
        }
      })
      .subscribe()

    return () => {
      supabase.removeChannel(subscription)
    }
  }, [orderId])

  const startCountdown = (almost_ready_at: string) => {
    const readyTime = addSeconds(parseISO(almost_ready_at), 180)
    
    const updateCountdown = () => {
      const remaining = differenceInSeconds(readyTime, new Date())
      setTimeLeft(remaining > 0 ? remaining : 0)
    }
    
    updateCountdown()
    const timer = setInterval(updateCountdown, 1000)
    return () => clearInterval(timer)
  }

  // Handle ticking timer independently
  useEffect(() => {
    if (order?.status === 'almost_ready' && order.almost_ready_at && timeLeft === null) {
      const cleaner = startCountdown(order.almost_ready_at)
      return cleaner
    }
  }, [order, timeLeft])

  // Clear from active orders if completed
  useEffect(() => {
    if (order?.status === 'delivered') {
      try {
        const stored = localStorage.getItem('pops_active_orders')
        if (stored) {
          const parsed = JSON.parse(stored)
          const filtered = parsed.filter((o: any) => o.id !== order.id)
          localStorage.setItem('pops_active_orders', JSON.stringify(filtered))
        }
      } catch(e) {}
    }
  }, [order?.status, order?.id])

  if (loading) return (
    <div className="flex h-screen items-center justify-center bg-brand-bg">
      <div className="h-10 w-10 animate-pulse rounded-full bg-brand-coral" />
    </div>
  )

  if (error || !order) return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-brand-bg p-4 text-center">
      <div className="mb-4 rounded-full bg-white p-4 text-5xl">☹️</div>
      <h1 className="font-display text-2xl text-slate-800">{error}</h1>
      <a href="/" className="mt-6 font-medium text-brand-purple hover:underline">Volver al inicio</a>
    </div>
  )

  const isZeroData = timeLeft === 0

  return (
    <div className="min-h-screen bg-brand-bg pb-24 font-sans text-slate-800">
      {/* Status Header */}
      {order.status === 'ready' && (
        <div className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-brand-purple text-white animate-in fade-in duration-500">
          <div className="mb-6 text-7xl">🎉</div>
          <h1 className="mb-2 font-display text-4xl text-center px-4 leading-tight">¡Tu pedido está listo!</h1>
          <p className="text-xl opacity-90">Pasa a recogerlo en caja</p>
          <a href="/" className="mt-12 rounded-full bg-white px-8 py-3 font-semibold tracking-wide text-brand-purple hover:bg-brand-bg transition-colors shadow-lg">Volver al menú</a>
        </div>
      )}

      {order.status === 'delivered' ? (
        <div className="bg-brand-bg p-8 pt-12 text-center text-slate-800 animate-in slide-in-from-top-10">
          <div className="mb-4 text-5xl">✅</div>
          <h1 className="font-display text-3xl text-brand-purple">Pedido Entregado</h1>
          <p className="mt-2 font-display text-xl text-slate-600">¡Gracias por tu visita!</p>
          <p className="mt-1 text-slate-500">Vuelve pronto a Pops</p>
          <a 
            href="/" 
            className="mt-8 flex w-full items-center justify-center rounded-2xl bg-white px-4 py-3.5 font-medium text-brand-purple shadow-sm border border-slate-100 hover:bg-brand-purple/5 transition-colors"
          >
            Ver el menú de nuevo
          </a>
        </div>
      ) : (
        <div className="rounded-b-[40px] bg-white p-8 pt-12 text-center shadow-sm relative overflow-hidden">
          {order.status === 'pending' && (
            <div className="relative z-10 flex flex-col items-center">
              <div className="mb-2 h-16 w-16 animate-pulse rounded-full bg-brand-bg flex items-center justify-center text-3xl">👨‍🍳</div>
              <h2 className="font-display text-2xl text-brand-purple">Estamos preparando tu pedido</h2>
            </div>
          )}
          {order.status === 'almost_ready' && (
            <div className={`relative z-10 flex flex-col items-center ${isZeroData ? 'animate-pulse' : ''}`}>
              <div className="mb-2 font-display text-5xl text-brand-coral drop-shadow-sm flex shrink-0 min-w-32 justify-center">
                {isZeroData ? '0:00' : `${Math.floor((timeLeft || 0) / 60)}:${((timeLeft || 0) % 60).toString().padStart(2, '0')}`}
              </div>
              <h2 className="font-display text-2xl text-brand-purple">
                {isZeroData ? '¡Ya casi!' : 'Preparando tus dulces'}
              </h2>
            </div>
          )}
          {/* Subtle decoration background */}
          <div className="absolute -left-10 -top-10 h-32 w-32 rounded-full bg-brand-bg/50 mix-blend-multiply blur-xl" />
          <div className="absolute -right-10 top-0 h-40 w-40 rounded-full bg-brand-purple/5 mix-blend-multiply blur-2xl" />
        </div>
      )}

      {/* Summary */}
      {order.status !== 'delivered' && order.status !== 'ready' && (
        <div className="mx-auto mt-6 max-w-lg px-4 flex flex-col pt-4 gap-6">
          <Card className="p-6">
            <h3 className="mb-4 font-display text-xl text-slate-800">Resumen (<span className="text-brand-purple">{order.pickup_time}</span>)</h3>
            <div className="space-y-4">
              {order.order_items.map(item => (
                <div key={item.id} className="flex justify-between border-b border-slate-100 pb-3 last:border-0 last:pb-0">
                  <div>
                    <p className="font-medium text-slate-800">{item.quantity}x {item.product_name}</p>
                  </div>
                  <p className="font-medium text-brand-coral">${(item.quantity * item.unit_price).toFixed(2)}</p>
                </div>
              ))}
            </div>
            {order.notes && (
              <div className="mt-4 rounded-xl bg-brand-bg p-3 text-sm text-slate-700">
                <span className="font-bold text-slate-600 block mb-1">Notas:</span>
                {order.notes}
              </div>
            )}
            <div className="mt-6 flex justify-between font-display text-lg text-slate-800">
              <span>Total</span>
              <span>${order.total.toFixed(2)}</span>
            </div>
          </Card>

          {/* Chat */}
          <OrderChat orderId={orderId} initialMessages={order.messages || []} token={order.customer_token} isStaff={false} />

          <a 
            href="/" 
            className="mt-2 mb-8 flex w-full items-center justify-center rounded-2xl bg-white px-4 py-3.5 font-medium text-brand-purple shadow-sm border border-slate-100 hover:bg-brand-purple/5 transition-colors"
          >
            Volver al Menú Principal
          </a>
        </div>
      )}
    </div>
  )
}
