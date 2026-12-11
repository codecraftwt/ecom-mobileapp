import { StoreConfig } from '../types/platform';

/** Same rule as the API: the fee depends on what the goods cost after discounts. */
export function deliveryFee(store: StoreConfig | null | undefined, goodsTotal: number): number {
  const config = store?.shippingConfig;
  if (!config?.flatFee) return 0;
  return config.freeAbove > 0 && goodsTotal >= config.freeAbove ? 0 : config.flatFee;
}
