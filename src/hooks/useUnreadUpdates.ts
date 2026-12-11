import { useMemo } from 'react';
import { useMessagesStore } from '../stores/useMessagesStore';
import { useOrdersStore } from '../stores/useOrdersStore';
import { useShopper } from '../stores/useShopperStore';
import { orderUpdates } from '../utils/orderStatus';

/** Unread store messages, plus order updates since Notifications was last opened. */
export function useUnreadUpdates(): number {
  const orders = useOrdersStore((s) => s.orders);
  const seenAt = useShopper((s) => s.updatesSeenAt);
  const unreadMessages = useMessagesStore((s) => s.messages.filter((m) => !m.isRead).length);
  // Placing an order is the shopper's own doing, so it isn't news.
  const updates = useMemo(
    () => orderUpdates(orders).filter((u) => u.status !== 'pending' && u.createdAt > seenAt).length,
    [orders, seenAt],
  );
  return updates + unreadMessages;
}
