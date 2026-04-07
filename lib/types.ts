export type Category =
  | 'crepes_sal'
  | 'crepes_dulce'
  | 'especiales'
  | 'cafes_calientes'
  | 'cafes_frios'
  | 'otros'
  | 'galletas'
  | 'mini_cakes'
  | 'cake_pops'

export type OrderStatus = 'pending' | 'almost_ready' | 'ready' | 'delivered'

export type Sender = 'customer' | 'staff'

export interface Product {
  id: string
  name: string
  description: string | null
  price: number
  category: Category
  available: boolean
  sort_order: number
}

export interface Order {
  id: string
  customer_name: string
  customer_email: string
  pickup_time: string
  notes: string | null
  status: OrderStatus
  almost_ready_at: string | null
  ready_at: string | null
  total: number
  created_at: string
  customer_token: string
}

export interface OrderItem {
  id: string
  order_id: string
  product_id: string
  product_name: string
  unit_price: number
  quantity: number
}

export interface Message {
  id: string
  order_id: string
  sender: Sender
  body: string
  read: boolean
  created_at: string
}

// Supabase Database schema — matches supabase-js v2 generic expectations
export interface Database {
  public: {
    Tables: {
      products: {
        Row: Product
        Insert: Omit<Product, 'id'> & { id?: string }
        Update: Partial<Product>
        Relationships: []
      }
      orders: {
        Row: Order
        Insert: Omit<Order, 'id' | 'created_at'> & { id?: string; created_at?: string }
        Update: Partial<Order>
        Relationships: []
      }
      order_items: {
        Row: OrderItem
        Insert: Omit<OrderItem, 'id'> & { id?: string }
        Update: Partial<OrderItem>
        Relationships: []
      }
      messages: {
        Row: Message
        Insert: Omit<Message, 'id' | 'created_at' | 'read'> & {
          id?: string
          created_at?: string
          read?: boolean
        }
        Update: Partial<Message>
        Relationships: []
      }
    }
    Views: Record<string, never>
    Functions: Record<string, never>
    Enums: Record<string, never>
    CompositeTypes: Record<string, never>
  }
}

// Request shapes
export interface CreateOrderBody {
  customer_name: string
  customer_email: string
  pickup_time: string
  notes?: string
  items: { product_id: string; quantity: number }[]
}

export interface UpdateStatusBody {
  status: OrderStatus
}

export interface PostMessageBody {
  sender: Sender
  body: string
}
