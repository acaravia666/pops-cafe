"use client"

import React, { useState, useEffect } from 'react'
import { getOrdersTimeline, getMessages, updateOrderStatus, markMessagesAsRead } from '@/lib/api-client'
import { Order, Message, OrderStatus } from '@/lib/types'
import { supabase } from '@/lib/supabase'
import { Card } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Badge } from '@/components/ui/Badge'
import OrderChat from '@/components/customer/OrderChat'
import { differenceInMinutes, parseISO } from 'date-fns'
import { MessageCircle, Clock, ChevronDown, ChevronUp, AlertCircle, ShoppingBag } from 'lucide-react'

export default function AdminOrderList({ password }: { password: string }) {
  const [orders, setOrders] = useState<(Order & { order_items: any[] })[]>([])
  const [unreadMap, setUnreadMap] = useState<Record<string, number>>({})
  const [expandedId, setExpandedId] = useState<string | null>(null)
  const [messagesObj, setMessagesObj] = useState<Record<string, Message[]>>({})
  const [now, setNow] = useState(new Date())

  // Keep time ticking
  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 60000)
    return () => clearInterval(timer)
  }, [])

  useEffect(() => {
    getOrdersTimeline(password).then(data => {
      const sorted = [...data].sort((a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime())
      setOrders(sorted)
    })

    const orderSub = supabase.channel('admin-orders')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'orders' }, (payload) => {
        if (payload.eventType === 'INSERT') {
          getOrdersTimeline(password).then(data => {
            const sorted = [...data].sort((a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime())
            setOrders(sorted)
          })
        } else if (payload.eventType === 'UPDATE') {
          setOrders(prev => prev.map(o => o.id === payload.new.id ? { ...o, ...payload.new } : o))
        }
      })
      .subscribe()

    const msgSub = supabase.channel('admin-messages-global')
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'messages' }, (payload) => {
        const msg = payload.new as Message
        if (msg.sender === 'customer' && !msg.read) {
          setUnreadMap(prev => ({ ...prev, [msg.order_id]: (prev[msg.order_id] || 0) + 1 }))
        }
      })
      .subscribe()

    return () => {
      supabase.removeChannel(orderSub)
      supabase.removeChannel(msgSub)
    }
  }, [password])

  useEffect(() => {
    if (expandedId) {
      setUnreadMap(prev => {
        if (prev[expandedId] === 0) return prev
        return { ...prev, [expandedId]: 0 }
      })
      markMessagesAsRead(expandedId, password).catch(console.error)
    }
  }, [expandedId, password])

  const handleExpand = async (id: string) => {
    if (expandedId === id) {
      setExpandedId(null)
      return
    }
    
    setUnreadMap(prev => ({ ...prev, [id]: 0 }))
    setExpandedId(id)
    
    try {
      const msgs = await getMessages(id, undefined, password)
      setMessagesObj(prev => ({ ...prev, [id]: msgs }))
      await markMessagesAsRead(id, password)
    } catch (e) {
      console.error(e)
    }
  }

  const handleStatusUpdate = async (id: string, status: OrderStatus) => {
    try {
      await updateOrderStatus(id, status, password)
      setOrders(prev => prev.map(o => o.id === id ? { ...o, status } : o))
    } catch (e) {
      console.error(e)
    }
  }

  const getStatusBadge = (status: OrderStatus) => {
    switch (status) {
      case 'pending': return <Badge variant="warning" className="bg-orange-100 text-orange-700 border-orange-200">Pendiente</Badge>
      case 'almost_ready': return <Badge variant="purple" className="bg-brand-purple/10 text-brand-purple border-brand-purple/20">Casi listo</Badge>
      case 'ready': return <Badge variant="success" className="bg-green-100 text-green-700 border-green-200">Listo</Badge>
      case 'delivered': return <Badge variant="default" className="bg-slate-100 text-slate-700">Entregado</Badge>
    }
  }

  return (
    <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 items-start pb-20 animate-fade-in">
      {orders.filter(o => o.status !== 'delivered').map(order => {
        const elapsed = differenceInMinutes(now, parseISO(order.created_at))
        const unreadCount = unreadMap[order.id] || 0
        const isExpanded = expandedId === order.id

        return (
          <Card 
            key={order.id} 
            className={`flex flex-col border overflow-hidden transition-all duration-300 ${
              isExpanded ? 'ring-2 ring-brand-purple/50 shadow-xl scale-[1.02]' : 'hover:shadow-lg hover:border-slate-300 bg-white'
            }`}
          >
            {/* Header */}
            <div className={`border-b p-4 pb-4 flex justify-between items-start gap-2 ${
              order.status === 'ready' ? 'bg-green-50/50' : 'bg-slate-50/50'
            }`}>
              <div className="min-w-0 flex-1">
                <h3 className="font-display text-lg text-slate-900 truncate" title={order.customer_name}>
                  {order.customer_name}
                </h3>
                <div className="flex items-center text-xs font-medium text-slate-500 mt-1.5 gap-1.5">
                  <div className="bg-white px-2 py-1 rounded border shadow-sm flex items-center gap-1.5">
                    <Clock className="w-3.5 h-3.5 text-brand-purple" />
                    <span>Para: <strong className="text-slate-800">{order.pickup_time}</strong></span>
                  </div>
                </div>
              </div>
              <div className="text-right flex flex-col items-end gap-2">
                {getStatusBadge(order.status)}
                <span className={`text-[11px] font-bold px-2 py-0.5 rounded-md shadow-sm ${
                  elapsed > 15 
                    ? 'text-white bg-brand-coral animate-pulse' 
                    : 'text-slate-600 bg-slate-200/80 border'
                }`}>
                  {elapsed} min
                </span>
              </div>
            </div>

            {/* List */}
            <div className="p-4 flex-1">
              <ul className="space-y-3 mb-4">
                {order.order_items.map(item => (
                  <li key={item.id} className="flex justify-between items-start text-sm">
                    <span className="font-medium text-slate-700 leading-snug">
                      <span className="inline-flex items-center justify-center w-5 h-5 rounded-md bg-brand-purple/10 text-brand-purple font-bold mr-2 text-xs">
                        {item.quantity}
                      </span>
                      {item.product_name}
                    </span>
                  </li>
                ))}
              </ul>
              {order.notes && (
                <div className="flex gap-2 bg-amber-50/80 text-amber-900 p-3 rounded-lg text-sm italic border border-amber-200">
                  <AlertCircle className="w-4 h-4 text-amber-500 flex-shrink-0 mt-0.5" />
                  <p>{order.notes}</p>
                </div>
              )}
            </div>

            {/* Summary + Actions */}
            <div className="p-4 border-t bg-slate-50/50 flex flex-col gap-3">
              <div className="flex justify-between items-center w-full">
                <span className="font-display font-medium text-slate-800 bg-white px-3 py-1 rounded-lg border shadow-sm">
                  ${order.total.toFixed(2)}
                </span>
                <button 
                  onClick={() => handleExpand(order.id)}
                  className={`flex items-center gap-1.5 text-sm font-medium transition-colors px-3 py-1.5 rounded-full border shadow-sm ${
                    unreadCount > 0 
                      ? 'bg-brand-coral text-white border-transparent shadow-brand-coral/20' 
                      : 'bg-white text-brand-purple hover:bg-brand-purple hover:text-white border-slate-200'
                  }`}
                >
                  <MessageCircle className="w-4 h-4" />
                  Chat
                  {unreadCount > 0 && (
                    <span className="bg-white text-brand-coral text-[10px] w-4 h-4 flex items-center justify-center rounded-full font-bold ml-1 border border-brand-coral/20">
                      {unreadCount}
                    </span>
                  )}
                  {isExpanded ? <ChevronUp className="w-4 h-4 opacity-70" /> : <ChevronDown className="w-4 h-4 opacity-70" />}
                </button>
              </div>

              {isExpanded && messagesObj[order.id] && (
                <div className="mt-2 -mx-4 -mb-4 bg-white border-t relative z-10">
                  <OrderChat
                    orderId={order.id}
                    initialMessages={messagesObj[order.id]}
                    token={password}
                    isStaff={true}
                  />
                </div>
              )}

              {!isExpanded && (
                <div className="grid grid-cols-1 gap-2 mt-2">
                  {order.status === 'pending' && (
                    <Button onClick={() => handleStatusUpdate(order.id, 'almost_ready')} className="w-full bg-brand-purple hover:bg-purple-600 shadow-md">
                      Marcar Casi listo
                    </Button>
                  )}
                  {order.status === 'almost_ready' && (
                    <Button onClick={() => handleStatusUpdate(order.id, 'ready')} className="w-full bg-green-500 hover:bg-green-600 shadow-md text-white border-transparent">
                      Marcar Listo
                    </Button>
                  )}
                  {order.status === 'ready' && (
                    <Button onClick={() => handleStatusUpdate(order.id, 'delivered')} className="w-full bg-slate-800 hover:bg-slate-900 shadow-md text-white">
                      Entregar al Cliente
                    </Button>
                  )}
                </div>
              )}
            </div>
          </Card>
        )
      })}
      
      {orders.filter(o => o.status !== 'delivered').length === 0 && (
        <div className="col-span-full py-24 text-center">
          <div className="mx-auto w-24 h-24 mb-6 rounded-full bg-slate-100 flex items-center justify-center border-4 border-white shadow-sm">
            <ShoppingBag className="w-10 h-10 text-slate-300" />
          </div>
          <h2 className="text-2xl font-display text-slate-700">Sin pedidos activos</h2>
          <p className="text-slate-500 mt-2">Aparecerán aquí en tiempo real cuando un cliente haga una orden.</p>
        </div>
      )}
    </div>
  )
}

