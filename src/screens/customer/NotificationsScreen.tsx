import { BadgePercent, BellOff } from 'lucide-react-native';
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
import { useOrdersStore } from '../../stores/useOrdersStore';
import { useShopper, useShopperStore } from '../../stores/useShopperStore';
import { useTheme } from '../../theme/ThemeProvider';
import { formatDateTime } from '../../utils/format';
import { ORDER_STATUS, orderUpdates } from '../../utils/orderStatus';
import { summarize } from '../../utils/product';

/**
 * Updates come from the shopper's own orders. The API's /notifications feed is written for
 * staff and lists every customer's orders, so it must not be shown here.
 */
export function NotificationsScreen() {
  const { colors, tints, spacing, radius } = useTheme();
  const insets = useSafeAreaInsets();
  const push = useNavStore((s) => s.push);
  const pop = useNavStore((s) => s.pop);
  const { orders, status, load } = useOrdersStore();
  const products = useCatalogStore((s) => s.products);
  const loadCatalog = useCatalogStore((s) => s.load);
  const seenAt = useShopper((s) => s.updatesSeenAt);
  // Frozen on open, so unread markers stay visible while the list is being read.
  const [seenBefore] = useState(seenAt);
  const [tab, setTab] = useState<'orders' | 'offers'>('orders');

  useEffect(() => {
    load().finally(() => useShopperStore.getState().markUpdatesSeen());
  }, [load]);

  const updates = useMemo(() => orderUpdates(orders), [orders]);
  const offers = useMemo(
    () =>
      products
        .filter((p) => summarize(p).discount > 0 && summarize(p).stock > 0)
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
    return updates.map((update) => {
      const unread = update.status !== 'pending' && update.createdAt > seenBefore;
      const first = update.order.items[0];
      return (
        <Pressable
          key={update.id}
          onPress={() => push({ name: 'orderDetail', order: update.order })}
          accessibilityRole="button"
          accessibilityLabel={`${unread ? 'New. ' : ''}${ORDER_STATUS[update.status].label}, order ${update.order.orderNumber}`}
          style={({ pressed }) => ({
            flexDirection: 'row',
            alignItems: 'center',
            gap: spacing.md,
            padding: spacing.md,
            borderRadius: radius.lg,
            backgroundColor: unread ? tints.primarySoft : colors.surface,
            opacity: pressed ? 0.7 : 1,
          })}
        >
          <ProductImage
            uri={first?.imageUrl}
            title={first?.title ?? ''}
            iconSize={24}
            style={{ width: 54, height: 62, borderRadius: radius.sm }}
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
              style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: colors.primary }}
            />
          ) : null}
        </Pressable>
      );
    });
  }

  return (
    <AppScreen
      scroll
      onRefresh={async () => {
        await Promise.all([load(), loadCatalog()]);
      }}
      header={<ScreenHeader title="Notifications" onBack={pop} />}
      contentContainerStyle={{ gap: spacing.md, paddingBottom: insets.bottom + spacing.lg }}
    >
      <SegmentedControl
        value={tab}
        onChange={setTab}
        options={[
          { value: 'orders', label: 'Order updates' },
          { value: 'offers', label: 'Offers' },
        ]}
      />
      {tab === 'orders' ? (
        renderUpdates()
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
