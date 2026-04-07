import OrderTracking from '@/components/customer/OrderTracking'

export default async function OrderPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  return <OrderTracking orderId={id} />
}
