import { BadgePercent, BellOff, MessageCircle } from 'lucide-react-native';
import React, { useEffect, useMemo, useState } from 'react';
import { Pressable, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ProductGrid, ProductImage } from '../../components/commerce';
import {
  AppScreen,
  AppText,
  EmptyState,
  ErrorState,
  ScreenHeader,
  SegmentedControl,
  SkeletonList,
} from '../../components/ui';
import { useNavStore } from '../../navigation/useNavStore';
import { useCatalogStore } from '../../stores/useCatalogStore';
import { useMessagesStore } from '../../stores/useMessagesStore';
import { useOrdersStore } from '../../stores/useOrdersStore';
import { useShopper, useShopperStore } from '../../stores/useShopperStore';
import { useTheme } from '../../theme/ThemeProvider';
import { formatDateTime } from '../../utils/format';
import { ORDER_STATUS, orderUpdates } from '../../utils/orderStatus';
import { summarize } from '../../utils/product';

/** Steps of the shopper's own orders, messages the store sent them, and current offers. */
export function NotificationsScreen() {
  const { colors, tints, spacing, radius, mode } = useTheme();
  const insets = useSafeAreaInsets();
  const push = useNavStore(s => s.push);
  const pop = useNavStore(s => s.pop);
  const { orders, status, load } = useOrdersStore();
  const products = useCatalogStore(s => s.products);
  const loadCatalog = useCatalogStore(s => s.load);
  const seenAt = useShopper(s => s.updatesSeenAt);
  // Frozen on open, so unread markers stay visible while the list is being read.
  const [seenBefore] = useState(seenAt);
  const [tab, setTab] = useState<'orders' | 'messages' | 'offers'>('orders');

  useEffect(() => {
    load().finally(() => useShopperStore.getState().markUpdatesSeen());
  }, [load]);

  const {
    messages,
    status: messagesStatus,
    load: loadMessages,
  } = useMessagesStore();
  useEffect(() => {
    void loadMessages();
  }, [loadMessages]);

  // Like the order markers, "new" stays visible until the screen is left.
  const [newIds, setNewIds] = useState<string[]>([]);
  useEffect(() => {
    if (tab !== 'messages') return;
    const unread = messages.filter(m => !m.isRead).map(m => m._id);
    if (unread.length === 0) return;
    setNewIds(ids => [...new Set([...ids, ...unread])]);
    void useMessagesStore.getState().markAllRead();
  }, [tab, messages]);

  const updates = useMemo(() => orderUpdates(orders), [orders]);
  const offers = useMemo(
    () =>
      products
        .filter(p => summarize(p).discount > 0 && summarize(p).stock > 0)
        .sort((a, b) => summarize(b).discount - summarize(a).discount),
    [products],
  );

  function renderUpdates() {
    if (status === 'error') return <ErrorState onRetry={() => void load()} />;
    if (status !== 'ready') return <SkeletonList />;
    if (updates.length === 0) {
      return (
        <EmptyState
          icon={BellOff}
          title="Nothing new"
          message="When you place an order, every step of its journey shows up here."
        />
      );
    }
    return updates.map(update => {
      const unread =
        update.status !== 'pending' && update.createdAt > seenBefore;
      const first = update.order.items[0];
      return (
        <Pressable
          key={update.id}
          onPress={() => push({ name: 'orderDetail', order: update.order })}
          accessibilityRole="button"
          accessibilityLabel={`${unread ? 'New. ' : ''}${
            ORDER_STATUS[update.status].label
          }, order ${update.order.orderNumber}`}
          style={({ pressed }) => ({
            flexDirection: 'row',
            alignItems: 'center',
            gap: spacing.md,
            padding: spacing.md,
            borderRadius: radius.lg,
            backgroundColor: unread ? tints.cream : colors.surface,
            borderWidth: 1,
            borderColor: unread
              ? colors.accent
              : mode === 'dark'
              ? colors.border
              : 'rgba(0,0,0,0.06)',
            opacity: pressed ? 0.7 : 1,
          })}
        >
          <ProductImage
            uri={first?.imageUrl}
            title={first?.title ?? ''}
            iconSize={24}
            style={{ width: 54, height: 54, borderRadius: radius.md }}
          />
          <View style={{ flex: 1, gap: 1 }}>
            <AppText weight="600">{ORDER_STATUS[update.status].label}</AppText>
            <AppText variant="bodySm" tone="muted" numberOfLines={1}>
              {update.order.orderNumber}
              {first ? ` · ${first.title}` : ''}
            </AppText>
            <AppText variant="caption" tone="muted">
              {formatDateTime(update.createdAt)}
            </AppText>
          </View>
          {unread ? (
            <View
              style={{
                width: 8,
                height: 8,
                borderRadius: 4,
                backgroundColor: colors.text,
              }}
            />
          ) : null}
        </Pressable>
      );
    });
  }

  function renderMessages() {
    if (messagesStatus === 'error')
      return <ErrorState onRetry={() => void loadMessages()} />;
    if (messagesStatus !== 'ready') return <SkeletonList />;
    if (messages.length === 0) {
      return (
        <EmptyState
          icon={MessageCircle}
          title="No messages"
          message="News and offers from the store will show up here."
        />
      );
    }
    return messages.map(message => (
      <Pressable
        key={message._id}
        disabled={!message.data?.ticketId}
        onPress={() =>
          message.data?.ticketId &&
          push({ name: 'supportTicket', ticketId: message.data.ticketId })
        }
        accessibilityRole={message.data?.ticketId ? 'button' : undefined}
        style={({ pressed }) => ({
          opacity: pressed ? 0.7 : 1,
          gap: 2,
          padding: spacing.lg,
          borderRadius: radius.lg,
          backgroundColor: newIds.includes(message._id)
            ? tints.cream
            : colors.surface,
          borderWidth: 1,
          borderColor: newIds.includes(message._id)
            ? colors.accent
            : mode === 'dark'
            ? colors.border
            : 'rgba(0,0,0,0.06)',
        })}
      >
        <AppText weight="600">{message.title}</AppText>
        <AppText variant="bodySm">{message.body}</AppText>
        <AppText variant="caption" tone="muted">
          {formatDateTime(message.createdAt)}
        </AppText>
      </Pressable>
    ));
  }

  return (
    <AppScreen
      scroll
      onRefresh={async () => {
        await Promise.all([load(), loadMessages(), loadCatalog()]);
      }}
      header={<ScreenHeader title="Notifications" onBack={pop} />}
      contentContainerStyle={{
        gap: spacing.md,
        paddingBottom: insets.bottom + spacing.lg,
      }}
    >
      <SegmentedControl
        value={tab}
        onChange={setTab}
        options={[
          { value: 'orders', label: 'Orders' },
          { value: 'messages', label: 'Messages' },
          { value: 'offers', label: 'Offers' },
        ]}
      />
      {tab === 'orders' ? (
        renderUpdates()
      ) : tab === 'messages' ? (
        renderMessages()
      ) : offers.length > 0 ? (
        <ProductGrid products={offers} />
      ) : (
        <EmptyState
          icon={BadgePercent}
          title="No offers right now"
          message="Marked-down products will be listed here."
        />
      )}
    </AppScreen>
  );
}
