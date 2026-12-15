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

export type CatalogSort = 'newest' | 'priceAsc' | 'priceDesc' | 'discount';

export interface CatalogParams {
  q?: string;
  categoryId?: string;
  page?: number;
  limit?: number;
  sort?: CatalogSort;
  minPrice?: number;
  maxPrice?: number;
  minDiscount?: number;
  inStock?: boolean;
  /** Price bands and the deals summary for the whole listing; first page only. */
  stats?: boolean;
}

export interface CatalogStats {
  priceEdges: number[];
  dealsCount: number;
  bestDiscount: number;
}

export interface Pagination {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  hasMore: boolean;
}

export interface CatalogPage {
  items: Product[];
  pagination: Pagination;
  stats?: CatalogStats;
}

/** One page of products. Sorting and filters run on the server, so they cover the whole catalogue. */
export async function fetchProductPage(
  params: CatalogParams = {},
): Promise<CatalogPage> {
  const query = new URLSearchParams();
  if (params.q?.trim()) query.set('q', params.q.trim());
  if (params.categoryId) query.set('categoryId', params.categoryId);
  if (params.page && params.page > 1) query.set('page', String(params.page));
  if (params.limit) query.set('limit', String(params.limit));
  if (params.sort && params.sort !== 'newest') query.set('sort', params.sort);
  if (params.minPrice !== undefined)
    query.set('minPrice', String(params.minPrice));
  if (params.maxPrice !== undefined)
    query.set('maxPrice', String(params.maxPrice));
  if (params.minDiscount) query.set('minDiscount', String(params.minDiscount));
  if (params.inStock) query.set('inStock', 'true');
  if (params.stats) query.set('stats', 'true');
  const res = await apiFetch<{ success: boolean; data: CatalogPage }>(
    `/storefront/products?${query.toString()}`,
  );
  return res.data;
}

export async function fetchProducts(
  params: CatalogParams = {},
): Promise<Product[]> {
  return (await fetchProductPage(params)).items;
}

/** Up to 100 products by ID in one request, e.g. to refresh a wishlist. */
export async function fetchProductsByIds(ids: string[]): Promise<Product[]> {
  if (ids.length === 0) return [];
  const res = await apiFetch<{ success: boolean; data: CatalogPage }>(
    `/storefront/products?ids=${ids.slice(0, 100).join(',')}`,
  );
  return res.data.items;
}

export async function fetchProduct(id: string): Promise<Product> {
  const res = await apiFetch<{ success: boolean; data: Product }>(
    `/storefront/products/${id}`,
  );
  return res.data;
}

const HOME_PRODUCTS = 48;

/** Latest products and categories, shared by Home, Search and recommendations. */
export const useCatalogStore = create<CatalogState>()(set => ({
  products: [],
  categories: [],
  banners: [],
  status: 'idle',

  load: async () => {
    set(s => ({ status: s.status === 'ready' ? 'ready' : 'loading' }));
    try {
      const [products, categories, banners] = await Promise.all([
        // Home's rails and shelves need a good spread, not the whole catalogue.
        fetchProducts({ limit: HOME_PRODUCTS }),
        apiFetch<{ success: boolean; data: Category[] }>(
          '/storefront/categories',
        ),
        // Home has its own banners to fall back on, so these may fail.
        apiFetch<{ success: boolean; data: StoreBanner[] }>(
          '/storefront/banners',
        )
          .then(res => res.data)
          .catch(() => []),
      ]);
      set({ products, categories: categories.data, banners, status: 'ready' });
    } catch {
      // A failed refresh keeps whatever is already on screen.
      set(s => ({ status: s.products.length > 0 ? 'ready' : 'error' }));
    }
  },
}));
