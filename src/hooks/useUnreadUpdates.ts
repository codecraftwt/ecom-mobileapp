import { useMemo } from 'react';
import { useOrdersStore } from '../stores/useOrdersStore';
import { useShopper } from '../stores/useShopperStore';
import { orderUpdates } from '../utils/orderStatus';

/** Order updates since the shopper last opened Notifications, not counting placing the order. */
export function useUnreadUpdates(): number {
  const orders = useOrdersStore((s) => s.orders);
  const seenAt = useShopper((s) => s.updatesSeenAt);
  return useMemo(
    () => orderUpdates(orders).filter((u) => u.status !== 'pending' && u.createdAt > seenAt).length,
    [orders, seenAt],
  );
}
