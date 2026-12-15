import { ChevronRight, Package } from 'lucide-react-native';
import React, { useCallback, useMemo, useState } from 'react';
import { FlatList, Platform, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ProductImage } from '../../components/commerce';
import {
  AppBadge,
  AppScreen,
  AppText,
  Chip,
  EmptyState,
  ErrorState,
  FadeIn,
  IconTile,
  ListFooter,
  PressableScale,
  ScreenHeader,
  SkeletonList,
  staggerDelay,
  useRefresh,
} from '../../components/ui';
import { useNavStore } from '../../navigation/useNavStore';
import { usePagedList } from '../../hooks/usePagedList';
import {
  fetchOrdersPage,
  OrderCounts,
  OrderFilter,
  useOrdersStore,
} from '../../stores/useOrdersStore';
import { useTheme } from '../../theme/ThemeProvider';
import { Order } from '../../types/platform';
import { formatDate, formatMoney, plural } from '../../utils/format';
import { ORDER_STATUS } from '../../utils/orderStatus';

const MAX_THUMBS = 4;

const PAGE_SIZE = 15;

const FILTERS: Array<{ value: OrderFilter; label: string }> = [
  { value: 'all', label: 'All' },
  { value: 'open', label: 'In progress' },
  { value: 'closed', label: 'Past orders' },
];

function OrderCard({ order }: { order: Order }) {
  const { colors, tints, store, spacing, radius, mode } = useTheme();
  const push = useNavStore(s => s.push);
  const status = ORDER_STATUS[order.status];
  const units = order.items.reduce((sum, i) => sum + i.quantity, 0);
  const hidden = order.items.length - MAX_THUMBS;

  return (
    <PressableScale
      onPress={() => push({ name: 'orderDetail', order })}
      accessibilityLabel={`Order ${order.orderNumber}, ${status.label}`}
      style={{
        backgroundColor: colors.surface,
        borderRadius: radius.lg,
        borderWidth: 1,
        borderColor: mode === 'dark' ? colors.border : 'rgba(0,0,0,0.06)',
        padding: spacing.lg,
        gap: spacing.md,
      }}
    >
      <View
        style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md }}
      >
        <IconTile icon={Package} size={38} />
        <View style={{ flex: 1 }}>
          <AppText variant="h3">{order.orderNumber}</AppText>
          <AppText variant="caption" tone="muted">
            {formatDate(order.createdAt)}
          </AppText>
        </View>
        <AppBadge label={status.label} tone={status.tone} />
      </View>

      <View style={{ flexDirection: 'row', gap: spacing.sm }}>
        {order.items.slice(0, MAX_THUMBS).map(item => (
          <ProductImage
            key={item.sku}
            uri={item.imageUrl}
            title={item.title}
            iconSize={24}
            style={{ width: 56, height: 56, borderRadius: radius.md }}
          />
        ))}
        {hidden > 0 ? (
          <View
            style={{
              width: 56,
              height: 56,
              borderRadius: radius.md,
              backgroundColor: tints.sunken,
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <AppText variant="bodySm" weight="600" tone="muted">
              +{hidden}
            </AppText>
          </View>
        ) : null}
        {order.items.length === 1 ? (
          <AppText
            variant="bodySm"
            numberOfLines={2}
            style={{ flex: 1, alignSelf: 'center' }}
          >
            {order.items[0].title}
          </AppText>
        ) : null}
      </View>

      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          gap: spacing.xs,
          paddingTop: spacing.md,
          borderTopWidth: 1,
          borderTopColor: colors.border,
        }}
      >
        <View style={{ flex: 1 }}>
          <AppText variant="caption" tone="muted">
            {plural(units, 'item')}
          </AppText>
          <AppText weight="700">
            {formatMoney(order.pricing.grandTotal, store)}
          </AppText>
        </View>
        <AppText variant="bodySm" weight="700" tone="primary">
          View details
        </AppText>
        <ChevronRight size={16} color={colors.primary} strokeWidth={2.4} />
      </View>
    </PressableScale>
  );
}

export function MyOrdersScreen() {
  const { spacing } = useTheme();
  const insets = useSafeAreaInsets();
  const pop = useNavStore(s => s.pop);
  const openTab = useNavStore(s => s.openTab);
  const counts = useOrdersStore(s => s.counts);
  const recent = useOrdersStore(s => s.orders);
  const [filter, setFilter] = useState<OrderFilter>('all');

  // Pages through the full history; the filter runs on the server.
  const list = usePagedList<Order, OrderCounts>(filter, async page => {
    const res = await fetchOrdersPage(page, filter, PAGE_SIZE);
    return {
      items: res.items,
      hasMore: res.pagination.hasMore,
      total: res.pagination.total,
      extra: res.counts,
    };
  });
  const refresh = list.refresh;
  const refreshControl = useRefresh(async () => {
    await Promise.all([refresh(), useOrdersStore.getState().load()]);
  });

  // An order changed elsewhere (cancelled, paid) shows its fresh state here too.
  const fresh = useMemo(() => new Map(recent.map(o => [o._id, o])), [recent]);
  const visible = useMemo(
    () => list.items.map(o => fresh.get(o._id) ?? o),
    [list.items, fresh],
  );
  const shownCounts = list.extra ?? counts;

  const renderItem = useCallback(
    ({ item, index }: { item: Order; index: number }) => (
      <FadeIn delay={index < 6 ? staggerDelay(index) : 0}>
        <OrderCard order={item} />
      </FadeIn>
    ),
    [],
  );

  let body: React.ReactNode;
  if (list.status === 'error') {
    body = <ErrorState onRetry={() => void refresh()} />;
  } else if (list.status !== 'ready') {
    body = (
      <View style={{ padding: spacing.lg }}>
        <SkeletonList />
      </View>
    );
  } else if (filter === 'all' && visible.length === 0) {
    body = (
      <EmptyState
        icon={Package}
        title="No orders yet"
        message="Once you place an order you can follow it here."
        actionLabel="Start shopping"
        onAction={() => openTab('shop')}
      />
    );
  } else {
    body = (
      <FlatList
        data={visible}
        keyExtractor={item => item._id}
        renderItem={renderItem}
        onEndReached={list.loadMore}
        onEndReachedThreshold={0.6}
        initialNumToRender={5}
        maxToRenderPerBatch={5}
        windowSize={7}
        removeClippedSubviews={Platform.OS === 'android'}
        refreshControl={refreshControl}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{
          padding: spacing.lg,
          paddingBottom: insets.bottom + spacing.lg,
          gap: spacing.md,
        }}
        ListFooterComponent={
          <ListFooter
            loading={list.loadingMore}
            failed={list.moreFailed}
            onRetry={list.loadMore}
          />
        }
        ListEmptyComponent={
          <EmptyState
            icon={Package}
            title="Nothing here"
            message={
              filter === 'open'
                ? 'You have no orders in progress.'
                : 'You have no past orders yet.'
            }
          />
        }
      />
    );
  }

  return (
    <AppScreen
      padded={false}
      header={
        <ScreenHeader tinted title="Your orders" onBack={pop}>
          <View style={{ flexDirection: 'row', gap: spacing.sm }}>
            {FILTERS.map(f => (
              <Chip
                key={f.value}
                label={
                  shownCounts[f.value] > 0
                    ? `${f.label} · ${shownCounts[f.value]}`
                    : f.label
                }
                selected={filter === f.value}
                onPress={() => setFilter(f.value)}
              />
            ))}
          </View>
        </ScreenHeader>
      }
    >
      {body}
    </AppScreen>
  );
}
