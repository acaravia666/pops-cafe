import {
  Product,
  Order,
  Message,
  CreateOrderBody,
  UpdateStatusBody,
  PostMessageBody,
} from './types'

const baseUrl = process.env.NEXT_PUBLIC_API_URL || ''

class ApiError extends Error {
  constructor(public status: number, message: string) {
    super(message)
  }
}

async function fetcher<T>(endpoint: string, options?: RequestInit): Promise<T> {
  const res = await fetch(`${baseUrl}${endpoint}`, options)
  const data = await res.json()
  
  if (!res.ok) {
    throw new ApiError(res.status, data.error || 'Unknown error occurred')
  }
  
  return data
}

// -----------------------------------------------------
// Products
export async function getProducts(): Promise<Product[]> {
  return fetcher<Product[]>('/api/products')
}

export async function toggleProductAvailability(id: string, available: boolean, adminPassword: string): Promise<Product> {
  return fetcher<Product>(`/api/products/${id}`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      'x-admin-password': adminPassword,
    },
    body: JSON.stringify({ available }),
  })
}

// -----------------------------------------------------
// Orders
export async function createOrder(data: CreateOrderBody): Promise<Order & { order_items: any[] }> {
  return fetcher<Order & { order_items: any[] }>('/api/orders', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  })
}

export async function getOrdersTimeline(adminPassword: string): Promise<(Order & { order_items: any[] })[]> {
  return fetcher<(Order & { order_items: any[] })[]>('/api/orders', {
    headers: { 'x-admin-password': adminPassword },
  })
}

/** Get order as customer (needs token) OR admin (needs password) */
export async function getOrder(id: string, customerToken?: string, adminPassword?: string): Promise<Order & { order_items: any[], messages: Message[] }> {
  const headers: Record<string, string> = {}
  if (customerToken) headers['x-customer-token'] = customerToken
  if (adminPassword) headers['x-admin-password'] = adminPassword

  return fetcher<Order & { order_items: any[], messages: Message[] }>(`/api/orders/${id}`, { headers })
}

export async function updateOrderStatus(id: string, status: UpdateStatusBody['status'], adminPassword: string): Promise<Order> {
  return fetcher<Order>(`/api/orders/${id}/status`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      'x-admin-password': adminPassword,
    },
    body: JSON.stringify({ status }),
  })
}

// -----------------------------------------------------
// Messages
export async function getMessages(id: string, customerToken?: string, adminPassword?: string): Promise<Message[]> {
  const headers: Record<string, string> = {}
  if (customerToken) headers['x-customer-token'] = customerToken
  if (adminPassword) headers['x-admin-password'] = adminPassword

  return fetcher<Message[]>(`/api/orders/${id}/messages`, { headers })
}

export async function postMessage(
  id: string,
  data: PostMessageBody,
  token?: string, // can be customer token or admin password
): Promise<Message> {
  const headers: Record<string, string> = { 'Content-Type': 'application/json' }
  if (data.sender === 'customer') {
    headers['x-customer-token'] = token || ''
  } else {
    headers['x-admin-password'] = token || ''
  }

  return fetcher<Message>(`/api/orders/${id}/messages`, {
    method: 'POST',
    headers,
    body: JSON.stringify(data),
  })
}

export async function markMessagesAsRead(id: string, adminPassword: string): Promise<{ updated: number }> {
  return fetcher<{ updated: number }>(`/api/orders/${id}/messages/read`, {
    method: 'PATCH',
    headers: { 'x-admin-password': adminPassword },
  })
}
