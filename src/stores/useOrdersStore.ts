import { create } from 'zustand';
import { apiFetch } from '../services/api';
import { Order } from '../types/platform';
import { useAuthStore } from './useAuthStore';

interface OrdersState {
  orders: Order[];
  status: 'idle' | 'loading' | 'ready' | 'error';
  load: () => Promise<void>;
}

export const useOrdersStore = create<OrdersState>()((set) => ({
  orders: [],
  status: 'idle',

  load: async () => {
    set((s) => ({ status: s.status === 'ready' ? 'ready' : 'loading' }));
    try {
      const res = await apiFetch<{ success: boolean; data: Order[] }>('/storefront/orders');
      set({ orders: res.data, status: 'ready' });
    } catch {
      set((s) => ({ status: s.orders.length > 0 ? 'ready' : 'error' }));
    }
  },
}));

useAuthStore.subscribe((state, prev) => {
  if (state.user?.id !== prev.user?.id) {
    useOrdersStore.setState({ orders: [], status: 'idle' });
  }
});
