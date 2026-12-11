import { create } from 'zustand';
import { apiFetch } from '../services/api';
import { Category, Product, StoreBanner } from '../types/platform';

interface CatalogState {
  products: Product[];
  categories: Category[];
  /** Set up by the store in its admin panel. Often empty. */
  banners: StoreBanner[];
  status: 'idle' | 'loading' | 'ready' | 'error';
  load: () => Promise<void>;
}

export async function fetchProducts(
  params: { q?: string; categoryId?: string } = {},
): Promise<Product[]> {
  const query = new URLSearchParams();
  if (params.q?.trim()) query.set('q', params.q.trim());
  if (params.categoryId) query.set('categoryId', params.categoryId);
  const res = await apiFetch<{ success: boolean; data: { items: Product[] } }>(
    `/storefront/products?${query.toString()}`,
  );
  return res.data.items;
}

export async function fetchProduct(id: string): Promise<Product> {
  const res = await apiFetch<{ success: boolean; data: Product }>(`/storefront/products/${id}`);
  return res.data;
}

/** Latest products and categories, shared by Home, Search and recommendations. */
export const useCatalogStore = create<CatalogState>()((set) => ({
  products: [],
  categories: [],
  banners: [],
  status: 'idle',

  load: async () => {
    set((s) => ({ status: s.status === 'ready' ? 'ready' : 'loading' }));
    try {
      const [products, categories, banners] = await Promise.all([
        fetchProducts(),
        apiFetch<{ success: boolean; data: Category[] }>('/storefront/categories'),
        // Home has its own banners to fall back on, so these may fail.
        apiFetch<{ success: boolean; data: StoreBanner[] }>('/storefront/banners')
          .then((res) => res.data)
          .catch(() => []),
      ]);
      set({ products, categories: categories.data, banners, status: 'ready' });
    } catch {
      // A failed refresh keeps whatever is already on screen.
      set((s) => ({ status: s.products.length > 0 ? 'ready' : 'error' }));
    }
  },
}));
