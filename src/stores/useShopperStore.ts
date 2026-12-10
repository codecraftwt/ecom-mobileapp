import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { apiFetch } from '../services/api';
import { safeAsyncStorage } from '../services/storage';
import { Product, SavedAddress } from '../types/platform';
import { useAuthStore } from './useAuthStore';

interface ShopperData {
  wishlist: Product[];
  addresses: SavedAddress[];
  recentSearches: string[];
  recentlyViewed: Product[];
  updatesSeenAt: string;
}

const EMPTY: ShopperData = {
  wishlist: [],
  addresses: [],
  recentSearches: [],
  recentlyViewed: [],
  updatesSeenAt: '',
};

interface ShopperState {
  byUser: Record<string, ShopperData>;
  sync: () => Promise<void>;
  toggleWishlist: (product: Product) => boolean;
  saveAddress: (address: SavedAddress) => void;
  removeAddress: (id: string) => void;
  setDefaultAddress: (id: string) => void;
  addSearch: (term: string) => void;
  removeSearch: (term: string) => void;
  clearSearches: () => void;
  addViewed: (product: Product) => void;
  markUpdatesSeen: () => void;
}

const currentUserId = () => useAuthStore.getState().user?.id ?? '';

/**
 * Shopper data the API has no endpoints for. It lives on this device, keyed by
 * user so accounts sharing a phone never see each other's lists or addresses.
 */
export const useShopperStore = create<ShopperState>()(
  persist(
    (set, get) => {
      const read = () => get().byUser[currentUserId()] ?? EMPTY;
      const write = (patch: Partial<ShopperData>) => {
        const id = currentUserId();
        if (!id) return;
        set((s) => ({ byUser: { ...s.byUser, [id]: { ...(s.byUser[id] ?? EMPTY), ...patch } } }));
      };
      const withOneDefault = (addresses: SavedAddress[], defaultId?: string) => {
        const id = defaultId ?? addresses.find((a) => a.isDefault)?.id ?? addresses[0]?.id;
        return addresses.map((a) => ({ ...a, isDefault: a.id === id }));
      };

      return {
        byUser: {},

        sync: async () => {
          const id = currentUserId();
          if (!id) return;
          try {
            const [addrRes, wishRes] = await Promise.all([
              apiFetch<{ success: boolean; data: SavedAddress[] }>('/storefront/addresses'),
              apiFetch<{ success: boolean; data: Product[] }>('/storefront/wishlist'),
            ]);
            write({ addresses: addrRes.data, wishlist: wishRes.data });
          } catch {
            // Keep cached local data if offline
          }
        },

        toggleWishlist: (product) => {
          const { wishlist } = read();
          const saved = wishlist.some((p) => p._id === product._id);
          write({
            wishlist: saved
              ? wishlist.filter((p) => p._id !== product._id)
              : [product, ...wishlist],
          });
          void apiFetch(`/storefront/wishlist/${product._id}`, { method: 'POST' }).catch(() => {});
          return !saved;
        },

        saveAddress: (address) => {
          const { addresses } = read();
          const exists = addresses.some((a) => a.id === address.id);
          const next = exists
            ? addresses.map((a) => (a.id === address.id ? address : a))
            : [...addresses, address];
          write({ addresses: withOneDefault(next, address.isDefault ? address.id : undefined) });
          void apiFetch('/storefront/addresses', {
            method: 'PUT',
            body: JSON.stringify(address),
          }).catch(() => {});
        },

        removeAddress: (id) => {
          write({ addresses: withOneDefault(read().addresses.filter((a) => a.id !== id)) });
          void apiFetch(`/storefront/addresses/${encodeURIComponent(id)}`, {
            method: 'DELETE',
          }).catch(() => {});
        },

        setDefaultAddress: (id) => {
          write({ addresses: withOneDefault(read().addresses, id) });
          void apiFetch(`/storefront/addresses/${encodeURIComponent(id)}/default`, {
            method: 'PATCH',
          }).catch(() => {});
        },

        addSearch: (term) => {
          const value = term.trim();
          if (!value) return;
          const rest = read().recentSearches.filter(
            (t) => t.toLowerCase() !== value.toLowerCase(),
          );
          write({ recentSearches: [value, ...rest].slice(0, 8) });
        },

        removeSearch: (term) =>
          write({ recentSearches: read().recentSearches.filter((t) => t !== term) }),

        clearSearches: () => write({ recentSearches: [] }),

        addViewed: (product) =>
          write({
            recentlyViewed: [
              product,
              ...read().recentlyViewed.filter((p) => p._id !== product._id),
            ].slice(0, 12),
          }),

        markUpdatesSeen: () => write({ updatesSeenAt: new Date().toISOString() }),
      };
    },
    {
      name: 'emapp-shopper-storage',
      storage: createJSONStorage(() => safeAsyncStorage),
      partialize: (state) => ({ byUser: state.byUser }),
    },
  ),
);

/** The signed-in shopper's slice. */
export function useShopper<T>(selector: (data: ShopperData) => T): T {
  const userId = useAuthStore((s) => s.user?.id ?? '');
  return useShopperStore((s) => selector(s.byUser[userId] ?? EMPTY));
}
