import { Product, ProductVariant } from '../types/platform';

export function activeVariants(product: Product): ProductVariant[] {
  return product.variants.filter(v => v.isActive !== false);
}

export function discountPercent(variant?: ProductVariant): number {
  if (!variant?.compareAtPrice || variant.compareAtPrice <= variant.price)
    return 0;
  return Math.round(
    ((variant.compareAtPrice - variant.price) / variant.compareAtPrice) * 100,
  );
}

export interface ProductSummary {
  price: number;
  compareAtPrice?: number;
  discount: number;
  stock: number;
  hasPriceRange: boolean;
}

/** Card-level pricing: the cheapest variant, with the discount that applies to that same variant. */
export function summarize(product: Product): ProductSummary {
  const variants = activeVariants(product);
  const cheapest = variants.reduce<ProductVariant | undefined>(
    (best, v) => (!best || v.price < best.price ? v : best),
    undefined,
  );
  const discount = discountPercent(cheapest);
  return {
    price: cheapest?.price ?? 0,
    compareAtPrice: discount > 0 ? cheapest?.compareAtPrice : undefined,
    discount,
    stock: variants.reduce((sum, v) => sum + v.stockQty, 0),
    hasPriceRange: variants.some(v => v.price !== cheapest?.price),
  };
}

export function galleryImages(product: Product): string[] {
  const all = [
    ...product.images,
    ...activeVariants(product).map(v => v.imageUrl),
  ];
  return [...new Set(all.filter((url): url is string => Boolean(url)))];
}

export type SortKey = 'newest' | 'priceAsc' | 'priceDesc' | 'discount';

export interface ProductFilters {
  minPrice?: number;
  maxPrice?: number;
  minDiscount: number;
  inStockOnly: boolean;
}

export const NO_FILTERS: ProductFilters = {
  minDiscount: 0,
  inStockOnly: false,
};

export function countFilters(filters: ProductFilters): number {
  return (
    (filters.minPrice !== undefined || filters.maxPrice !== undefined ? 1 : 0) +
    (filters.minDiscount > 0 ? 1 : 0) +
    (filters.inStockOnly ? 1 : 0)
  );
}

export function applyFilters(
  products: Product[],
  filters: ProductFilters,
  sort: SortKey,
): Product[] {
  const rows = products
    .map(product => ({ product, info: summarize(product) }))
    .filter(
      ({ info }) =>
        (filters.minPrice === undefined || info.price >= filters.minPrice) &&
        (filters.maxPrice === undefined || info.price < filters.maxPrice) &&
        info.discount >= filters.minDiscount &&
        (!filters.inStockOnly || info.stock > 0),
    );

  // "newest" is the order the API already returns.
  if (sort === 'priceAsc') rows.sort((a, b) => a.info.price - b.info.price);
  if (sort === 'priceDesc') rows.sort((a, b) => b.info.price - a.info.price);
  if (sort === 'discount')
    rows.sort((a, b) => b.info.discount - a.info.discount);

  return rows.map(row => row.product);
}

export interface PriceBucket {
  min?: number;
  max?: number;
}

function roundNicely(value: number): number {
  if (value <= 0) return 0;
  const step = 10 ** Math.floor(Math.log10(value)) / 2;
  return Math.max(1, Math.round(value / step) * step);
}

/** Price bands cut from the products on screen, so they suit any catalogue or currency. */
export function priceBuckets(products: Product[]): PriceBucket[] {
  const prices = products.map(p => summarize(p).price).sort((a, b) => a - b);
  if (prices.length < 4) return [];

  const cuts = [0.25, 0.5, 0.75]
    .map(q => roundNicely(prices[Math.floor(prices.length * q)]))
    .filter((cut, i, all) => cut > prices[0] && all.indexOf(cut) === i);
  if (cuts.length === 0) return [];

  return [
    { max: cuts[0] },
    ...cuts.slice(0, -1).map((min, i) => ({ min, max: cuts[i + 1] })),
    { min: cuts[cuts.length - 1] },
  ];
}

/**
 * Price bands from the server's quartile edges for the whole listing (lowest price first),
 * rounded the same way as priceBuckets.
 */
export function bucketsFromEdges(edges: number[]): PriceBucket[] {
  if (edges.length < 2) return [];
  const cuts = edges
    .slice(1)
    .map(roundNicely)
    .filter((cut, i, all) => cut > edges[0] && all.indexOf(cut) === i);
  if (cuts.length === 0) return [];
  return [
    { max: cuts[0] },
    ...cuts.slice(0, -1).map((min, i) => ({ min, max: cuts[i + 1] })),
    { min: cuts[cuts.length - 1] },
  ];
}
