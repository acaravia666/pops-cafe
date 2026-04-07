"use client"

import React, { createContext, useContext, useState, useMemo } from 'react'

export interface CartItem {
  product_id: string
  name: string
  price: number
  quantity: number
}

interface CartContextValue {
  items: CartItem[]
  addItem: (item: CartItem) => void
  removeItem: (productId: string) => void
  updateQuantity: (productId: string, quantity: number) => void
  clearCart: () => void
  totalAmount: number
  totalItems: number
}

const CartContext = createContext<CartContextValue | undefined>(undefined)

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([])

  const addItem = (newItem: CartItem) => {
    setItems((currentItems) => {
      const existing = currentItems.find(i => i.product_id === newItem.product_id)
      if (existing) {
        return currentItems.map(i => 
          i.product_id === newItem.product_id 
            ? { ...i, quantity: i.quantity + newItem.quantity }
            : i
        )
      }
      return [...currentItems, newItem]
    })
  }

  const removeItem = (productId: string) => {
    setItems((current) => current.filter(i => i.product_id !== productId))
  }

  const updateQuantity = (productId: string, quantity: number) => {
    if (quantity <= 0) {
      removeItem(productId)
      return
    }
    setItems((current) => current.map(i => 
      i.product_id === productId ? { ...i, quantity } : i
    ))
  }

  const clearCart = () => setItems([])

  const totalAmount = useMemo(() => items.reduce((acc, item) => acc + (item.price * item.quantity), 0), [items])
  const totalItems = useMemo(() => items.reduce((acc, item) => acc + item.quantity, 0), [items])

  return (
    <CartContext.Provider value={{ items, addItem, removeItem, updateQuantity, clearCart, totalAmount, totalItems }}>
      {children}
    </CartContext.Provider>
  )
}

export function useCart() {
  const context = useContext(CartContext)
  if (!context) throw new Error("useCart must be used within CartProvider")
  return context
}
