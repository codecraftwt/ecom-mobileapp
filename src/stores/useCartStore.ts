import { create } from 'zustand';
import { apiFetch } from '../services/api';
import { CartItem } from '../types/platform';
import { useAuthStore } from './useAuthStore';

interface CartPayload {
  success: boolean;
  data: { items: CartItem[]; subtotal: number };
}

interface CartState {
  items: CartItem[];
  subtotal: number;
  status: 'idle' | 'loading' | 'ready' | 'error';
  /** Line being changed, so its controls can lock until the server answers. */
  pendingKey: string | null;
  load: () => Promise<void>;
  /** The API sets an absolute quantity; 0 removes the line. */
  setQuantity: (productId: string, sku: string, quantity: number) => Promise<void>;
  clear: () => Promise<void>;
  markOrdered: () => void;
}

const EMPTY = { items: [], subtotal: 0 };

export const cartKey = (productId: string, sku: string) => `${productId}:${sku}`;

export const useCartStore = create<CartState>()((set) => ({
  ...EMPTY,
  status: 'idle',
  pendingKey: null,

  load: async () => {
    set((s) => ({ status: s.status === 'ready' ? 'ready' : 'loading' }));
    try {
      const res = await apiFetch<CartPayload>('/storefront/cart');
      set({ items: res.data.items, subtotal: res.data.subtotal, status: 'ready' });
    } catch {
      set({ status: 'error' });
    }
  },

  setQuantity: async (productId, sku, quantity) => {
    set({ pendingKey: cartKey(productId, sku) });
    try {
      const res = await apiFetch<CartPayload>('/storefront/cart', {
        method: 'PUT',
        body: JSON.stringify({ productId, sku, quantity: Math.max(0, quantity) }),
      });
      set({ items: res.data.items, subtotal: res.data.subtotal, status: 'ready' });
    } finally {
      set({ pendingKey: null });
    }
  },

  clear: async () => {
    await apiFetch('/storefront/cart', { method: 'DELETE' });
    set(EMPTY);
  },

  markOrdered: () => set(EMPTY),
}));

export const selectCartCount = (s: CartState) =>
  s.items.reduce((sum, item) => sum + item.quantity, 0);

useAuthStore.subscribe((state, prev) => {
  if (state.user?.id !== prev.user?.id) {
    useCartStore.setState({ ...EMPTY, status: 'idle', pendingKey: null });
  }
});
