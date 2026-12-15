import { create } from 'zustand';
import { useAuthStore } from '../stores/useAuthStore';
import { Order, Product, SupportCategory } from '../types/platform';

export type CustomerTab = 'home' | 'shop' | 'wishlist' | 'bag' | 'account';

export type Route =
  | { name: 'search'; initialQuery?: string }
  | {
      name: 'listing';
      title: string;
      categoryId?: string;
      q?: string;
      minDiscount?: number;
    }
  | { name: 'product'; product: Product }
  | { name: 'checkout' }
  | { name: 'orderSuccess'; order: Order }
  | { name: 'orders' }
  | { name: 'orderDetail'; order: Order }
  | { name: 'addresses' }
  | { name: 'addressForm'; addressId?: string }
  | { name: 'notifications' }
  | { name: 'changePassword' }
  | { name: 'editProfile' }
  | { name: 'helpCenter' }
  | { name: 'supportTickets' }
  | { name: 'supportForm'; orderId?: string; category?: SupportCategory }
  | { name: 'supportTicket'; ticketId: string };

export interface StackEntry {
  key: number;
  route: Route;
  /** Playing its exit animation; already gone as far as navigation is concerned. */
  closing: boolean;
  /** Drop every screen underneath once this one has finished entering. */
  clearsBelow: boolean;
}

interface NavState {
  tab: CustomerTab;
  stack: StackEntry[];
  push: (route: Route) => void;
  /** Opens a screen that cannot be backed out of into the previous flow. */
  resetTo: (route: Route) => void;
  pop: () => void;
  /** Closes everything on top and lands on a tab. */
  openTab: (tab: CustomerTab) => void;
  /** Android back. Returns false when the app should close. */
  back: () => boolean;
  onEntered: (key: number) => void;
  onExited: (key: number) => void;
}

let nextKey = 1;

function entry(route: Route, clearsBelow: boolean): StackEntry {
  nextKey += 1;
  return { key: nextKey, route, closing: false, clearsBelow };
}

export const useNavStore = create<NavState>()((set, get) => ({
  tab: 'home',
  stack: [],

  push: (route) => set((s) => ({ stack: [...s.stack, entry(route, false)] })),

  resetTo: (route) => set((s) => ({ stack: [...s.stack, entry(route, true)] })),

  pop: () =>
    set((s) => {
      const top = [...s.stack].reverse().find((e) => !e.closing);
      if (!top) return s;
      return { stack: s.stack.map((e) => (e === top ? { ...e, closing: true } : e)) };
    }),

  openTab: (tab) =>
    set((s) => {
      const top = [...s.stack].reverse().find((e) => !e.closing);
      return { tab, stack: top ? [{ ...top, closing: true }] : [] };
    }),

  back: () => {
    const { stack, tab, pop } = get();
    if (stack.some((e) => !e.closing)) {
      pop();
      return true;
    }
    if (tab !== 'home') {
      set({ tab: 'home' });
      return true;
    }
    return false;
  },

  onEntered: (key) =>
    set((s) => {
      const index = s.stack.findIndex((e) => e.key === key);
      return index > 0 && s.stack[index].clearsBelow ? { stack: s.stack.slice(index) } : s;
    }),

  onExited: (key) => set((s) => ({ stack: s.stack.filter((e) => e.key !== key) })),
}));

useAuthStore.subscribe((state, prev) => {
  if (state.user?.id !== prev.user?.id) {
    useNavStore.setState({ tab: 'home', stack: [] });
  }
});
