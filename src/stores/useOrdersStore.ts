import { create } from 'zustand';
import { apiFetch } from '../services/api';
import { Order } from '../types/platform';
import { useAuthStore } from './useAuthStore';
import type { Pagination } from './useCatalogStore';

export type OrderFilter = 'all' | 'open' | 'closed';

export interface OrderCounts {
  all: number;
  open: number;
  closed: number;
}

export interface OrdersPage {
  items: Order[];
  pagination: Pagination;
  counts: OrderCounts;
}

/** One page of the shopper's orders, newest first. */
export async function fetchOrdersPage(
  page = 1,
  status: OrderFilter = 'all',
  limit = RECENT_LIMIT,
): Promise<OrdersPage> {
  const query = new URLSearchParams({
    page: String(page),
    limit: String(limit),
  });
  if (status !== 'all') query.set('status', status);
  const res = await apiFetch<{ success: boolean; data: OrdersPage }>(
    `/storefront/orders?${query.toString()}`,
  );
  return res.data;
}

/** Recent orders are enough for updates, shortcuts and the support form. */
const RECENT_LIMIT = 20;

interface OrdersState {
  /** The most recent orders only; the Orders screen pages through the rest. */
  orders: Order[];
  counts: OrderCounts;
  status: 'idle' | 'loading' | 'ready' | 'error';
  load: () => Promise<void>;
  /** Swaps in a fresher copy of one order, e.g. after it was cancelled. */
  upsert: (order: Order) => void;
}

const NO_COUNTS: OrderCounts = { all: 0, open: 0, closed: 0 };

export const useOrdersStore = create<OrdersState>()(set => ({
  orders: [],
  counts: NO_COUNTS,
  status: 'idle',

  load: async () => {
    set(s => ({ status: s.status === 'ready' ? 'ready' : 'loading' }));
    try {
      const res = await fetchOrdersPage(1);
      set({ orders: res.items, counts: res.counts, status: 'ready' });
    } catch {
      set(s => ({ status: s.orders.length > 0 ? 'ready' : 'error' }));
    }
  },

  upsert: order =>
    set(s => ({
      orders: s.orders.some(o => o._id === order._id)
        ? s.orders.map(o => (o._id === order._id ? order : o))
        : [order, ...s.orders],
    })),
}));

useAuthStore.subscribe((state, prev) => {
  if (state.user?.id !== prev.user?.id) {
    useOrdersStore.setState({ orders: [], counts: NO_COUNTS, status: 'idle' });
  }
});
