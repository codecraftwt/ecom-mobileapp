import { create } from 'zustand';
import { apiFetch } from '../services/api';
import { useAuthStore } from './useAuthStore';

export interface StoreMessage {
  _id: string;
  type: string;
  data?: { ticketId?: string; orderId?: string };
  title: string;
  body: string;
  isRead: boolean;
  createdAt: string;
}

interface MessagesState {
  messages: StoreMessage[];
  status: 'idle' | 'loading' | 'ready' | 'error';
  load: () => Promise<void>;
  markAllRead: () => Promise<void>;
}

/** News and offers the store sends to this shopper. */
export const useMessagesStore = create<MessagesState>()((set) => ({
  messages: [],
  status: 'idle',

  load: async () => {
    set((s) => ({ status: s.status === 'ready' ? 'ready' : 'loading' }));
    try {
      const res = await apiFetch<{ success: boolean; data: { items: StoreMessage[] } }>(
        '/notifications?limit=50',
      );
      set({ messages: res.data.items, status: 'ready' });
    } catch {
      set((s) => ({ status: s.messages.length > 0 ? 'ready' : 'error' }));
    }
  },

  markAllRead: async () => {
    try {
      await apiFetch('/notifications/read-all', { method: 'POST' });
      set((s) => ({ messages: s.messages.map((m) => ({ ...m, isRead: true })) }));
    } catch {
      // They stay unread and are marked the next time the screen opens.
    }
  },
}));

useAuthStore.subscribe((state, prev) => {
  if (state.user?.id !== prev.user?.id) {
    useMessagesStore.setState({ messages: [], status: 'idle' });
  }
});
