import { type BadgeTone } from '../components/ui/AppBadge';
import { Order, OrderStatus, PaymentMethod } from '../types/platform';

export const ORDER_STATUS: Record<
  OrderStatus,
  { label: string; tone: BadgeTone; message: string }
> = {
  pending: {
    label: 'Order placed',
    tone: 'warning',
    message: 'We have your order and will confirm it soon.',
  },
  confirmed: { label: 'Confirmed', tone: 'primary', message: 'Your order is confirmed.' },
  processing: { label: 'Being packed', tone: 'primary', message: 'Your items are being packed.' },
  shipped: { label: 'On the way', tone: 'primary', message: 'Your order has left the store.' },
  delivered: { label: 'Delivered', tone: 'success', message: 'Your order was delivered.' },
  cancelled: { label: 'Cancelled', tone: 'error', message: 'This order was cancelled.' },
  refunded: { label: 'Refunded', tone: 'neutral', message: 'This order was refunded.' },
};

export const TRACKING_STEPS: OrderStatus[] = [
  'pending',
  'confirmed',
  'processing',
  'shipped',
  'delivered',
];

export const PAYMENT_LABEL: Record<PaymentMethod, string> = {
  cod: 'Cash on delivery',
  stripe: 'Card (Stripe)',
  razorpay: 'Razorpay',
};

export function isClosed(status: OrderStatus): boolean {
  return status === 'delivered' || status === 'cancelled' || status === 'refunded';
}

export interface OrderUpdate {
  id: string;
  order: Order;
  status: OrderStatus;
  createdAt: string;
}

/** A shopper's notification feed, built from the timelines of their own orders. */
export function orderUpdates(orders: Order[]): OrderUpdate[] {
  return orders
    .flatMap((order) =>
      (order.timeline ?? []).map((entry, i) => ({
        id: `${order._id}-${i}`,
        order,
        status: entry.status,
        createdAt: entry.createdAt,
      })),
    )
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}
