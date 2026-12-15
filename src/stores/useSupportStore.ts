import { create } from 'zustand';
import { apiFetch } from '../services/api';
import { SupportCategory, SupportTicket } from '../types/platform';
import { useAuthStore } from './useAuthStore';

interface Envelope<T> {
  success: boolean;
  data: T;
}

export interface NewTicket {
  subject: string;
  category: SupportCategory;
  orderId?: string;
  message: string;
}

interface SupportState {
  tickets: SupportTicket[];
  status: 'idle' | 'loading' | 'ready' | 'error';
  load: () => Promise<void>;
  /** Full conversation; also tells the store the replies have been read. */
  fetchTicket: (id: string) => Promise<SupportTicket>;
  create: (input: NewTicket) => Promise<SupportTicket>;
  reply: (id: string, body: string) => Promise<SupportTicket>;
  resolve: (id: string) => Promise<SupportTicket>;
}

/** Swaps the updated request into the list, newest activity first. */
function upsert(list: SupportTicket[], ticket: SupportTicket): SupportTicket[] {
  const summary = { ...ticket };
  delete summary.messages;
  return [summary, ...list.filter((t) => t._id !== ticket._id)].sort((a, b) =>
    b.lastMessageAt.localeCompare(a.lastMessageAt),
  );
}

/** The shopper's requests to the store's support team. */
export const useSupportStore = create<SupportState>()((set) => ({
  tickets: [],
  status: 'idle',

  load: async () => {
    set((s) => ({ status: s.status === 'ready' ? 'ready' : 'loading' }));
    try {
      const res = await apiFetch<Envelope<{ items: SupportTicket[] }>>('/support/tickets');
      set({ tickets: res.data.items, status: 'ready' });
    } catch {
      set((s) => ({ status: s.tickets.length > 0 ? 'ready' : 'error' }));
    }
  },

  fetchTicket: async (id) => {
    const res = await apiFetch<Envelope<SupportTicket>>(`/support/tickets/${id}`);
    set((s) => ({ tickets: upsert(s.tickets, res.data) }));
    return res.data;
  },

  create: async (input) => {
    const res = await apiFetch<Envelope<SupportTicket>>('/support/tickets', {
      method: 'POST',
      body: JSON.stringify(input),
    });
    set((s) => ({ tickets: upsert(s.tickets, res.data) }));
    return res.data;
  },

  reply: async (id, body) => {
    const res = await apiFetch<Envelope<SupportTicket>>(`/support/tickets/${id}/messages`, {
      method: 'POST',
      body: JSON.stringify({ body }),
    });
    set((s) => ({ tickets: upsert(s.tickets, res.data) }));
    return res.data;
  },

  resolve: async (id) => {
    const res = await apiFetch<Envelope<SupportTicket>>(`/support/tickets/${id}/resolve`, {
      method: 'POST',
    });
    set((s) => ({ tickets: upsert(s.tickets, res.data) }));
    return res.data;
  },
}));

export const selectUnreadSupport = (s: SupportState) => s.tickets.filter((t) => t.unread).length;

useAuthStore.subscribe((state, prev) => {
  if (state.user?.id !== prev.user?.id) {
    useSupportStore.setState({ tickets: [], status: 'idle' });
  }
});
