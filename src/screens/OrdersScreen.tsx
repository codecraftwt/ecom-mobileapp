import {
  ChevronRight,
  ClipboardList,
  MapPin,
  Truck,
} from 'lucide-react-native';
import React, { useCallback, useEffect, useState } from 'react';
import { FlatList, ScrollView, View } from 'react-native';
import { ProductImage } from '../components/commerce';
import {
  AppBadge,
  AppButton,
  AppInput,
  AppScreen,
  AppText,
  Chip,
  EmptyState,
  ErrorState,
  FadeIn,
  PressableScale,
  Sheet,
  SkeletonList,
  staggerDelay,
  useRefresh,
} from '../components/ui';
import { apiFetch } from '../services/api';
import { toast } from '../stores/useToastStore';
import { useTheme } from '../theme/ThemeProvider';
import { Order, OrderStatus } from '../types/platform';
import { errorMessage } from '../utils/errors';
import { formatDateTime, formatMoney, plural } from '../utils/format';

const STATUS_FILTERS: Array<{ label: string; value: string }> = [
  { label: 'All', value: '' },
  { label: 'Pending', value: 'pending' },
  { label: 'Processing', value: 'processing' },
  { label: 'Shipped', value: 'shipped' },
  { label: 'Delivered', value: 'delivered' },
];

const NEXT_STATUSES: Record<OrderStatus, OrderStatus[]> = {
  pending: ['confirmed', 'processing', 'cancelled'],
  confirmed: ['processing', 'shipped', 'cancelled'],
  processing: ['shipped', 'cancelled'],
  shipped: ['delivered'],
  delivered: [],
  cancelled: [],
  refunded: [],
};

// Staff wording; shoppers see the friendlier labels in utils/orderStatus.
const STATUS_BADGE = {
  pending: { label: 'Pending', tone: 'warning' },
  confirmed: { label: 'Confirmed', tone: 'primary' },
  processing: { label: 'Processing', tone: 'primary' },
  shipped: { label: 'Shipped', tone: 'primary' },
  delivered: { label: 'Delivered', tone: 'success' },
  cancelled: { label: 'Cancelled', tone: 'error' },
  refunded: { label: 'Refunded', tone: 'error' },
} as const;

const STATUS_ACTION: Record<OrderStatus, string> = {
  pending: 'Mark pending',
  confirmed: 'Confirm order',
  processing: 'Start processing',
  shipped: 'Mark shipped',
  delivered: 'Mark delivered',
  cancelled: 'Cancel order',
  refunded: 'Mark refunded',
};

export function OrdersScreen() {
  const { colors, store, spacing, radius } = useTheme();

  const [statusFilter, setStatusFilter] = useState('');
  const [orders, setOrders] = useState<Order[]>([]);
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>(
    'loading',
  );

  // Kept after the sheet closes so its contents do not vanish mid-animation.
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [trackingNumber, setTrackingNumber] = useState('');
  const [updatingTo, setUpdatingTo] = useState<OrderStatus | null>(null);
  const [error, setError] = useState('');

  const loadOrders = useCallback(async () => {
    try {
      const params = new URLSearchParams();
      if (statusFilter) params.set('status', statusFilter);
      const res = await apiFetch<{
        success: boolean;
        data: { items: Order[] };
      }>(`/orders?${params.toString()}`);
      setOrders(res.data.items);
      setStatus('ready');
    } catch {
      setStatus('error');
    }
  }, [statusFilter]);

  useEffect(() => {
    setStatus('loading');
    void loadOrders();
  }, [loadOrders]);

  const refreshControl = useRefresh(loadOrders);

  async function updateStatus(nextStatus: OrderStatus) {
    if (!selectedOrder) return;
    setUpdatingTo(nextStatus);
    setError('');
    try {
      const res = await apiFetch<{ success: boolean; data: Order }>(
        `/orders/${selectedOrder._id}/status`,
        {
          method: 'PATCH',
          body: JSON.stringify({
            status: nextStatus,
            trackingNumber: trackingNumber || undefined,
          }),
        },
      );
      setSelectedOrder(res.data);
      setOrders(prev => prev.map(o => (o._id === res.data._id ? res.data : o)));
      setSheetOpen(false);
      toast.success(
        `${res.data.orderNumber} is now ${STATUS_BADGE[
          nextStatus
        ].label.toLowerCase()}`,
      );
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setUpdatingTo(null);
    }
  }

  function openOrder(order: Order) {
    setSelectedOrder(order);
    setTrackingNumber(order.fulfillment?.trackingNumber || '');
    setError('');
    setSheetOpen(true);
  }

  const nextStatuses = selectedOrder ? NEXT_STATUSES[selectedOrder.status] : [];
  const to = selectedOrder?.shippingAddress;

  let body: React.ReactNode;
  if (status === 'error') {
    body = (
      <ErrorState
        onRetry={() => {
          setStatus('loading');
          void loadOrders();
        }}
      />
    );
  } else if (status === 'loading') {
    body = (
      <View style={{ paddingHorizontal: spacing.lg }}>
        <SkeletonList />
      </View>
    );
  } else {
    body = (
      <FlatList
        data={orders}
        keyExtractor={item => item._id}
        refreshControl={refreshControl}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{
          paddingHorizontal: spacing.lg,
          paddingBottom: spacing.xl,
          gap: spacing.md,
        }}
        ListEmptyComponent={
          <EmptyState
            icon={ClipboardList}
            title="No orders found"
            message="Orders with this status will appear here."
          />
        }
        renderItem={({ item, index }) => (
          <FadeIn delay={index < 6 ? staggerDelay(index) : 0}>
            <PressableScale
              onPress={() => openOrder(item)}
              accessibilityLabel={`Order ${item.orderNumber}, ${
                STATUS_BADGE[item.status].label
              }`}
              style={{
                backgroundColor: colors.surface,
                borderRadius: radius.lg,
                padding: spacing.lg,
                gap: spacing.sm,
              }}
            >
              <View
                style={{
                  flexDirection: 'row',
                  justifyContent: 'space-between',
                }}
              >
                <AppText variant="h3">{item.orderNumber}</AppText>
                <AppBadge {...STATUS_BADGE[item.status]} />
              </View>
              <View
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: spacing.sm,
                }}
              >
                <View style={{ flex: 1 }}>
                  <AppText numberOfLines={1}>
                    {item.customer?.name || item.shippingAddress.name}
                  </AppText>
                  <AppText variant="caption" tone="muted">
                    {[
                      plural(item.items.length, 'item'),
                      formatDateTime(item.createdAt),
                    ]
                      .filter(Boolean)
                      .join(' · ')}
                  </AppText>
                </View>
                <AppText variant="h3">
                  {formatMoney(item.pricing.grandTotal, store)}
                </AppText>
                <ChevronRight size={18} color={colors.textMuted} />
              </View>
            </PressableScale>
          </FadeIn>
        )}
      />
    );
  }

  return (
    <AppScreen padded={false}>
      <View>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ padding: spacing.lg, gap: spacing.sm }}
        >
          {STATUS_FILTERS.map(f => (
            <Chip
              key={f.label}
              label={f.label}
              selected={statusFilter === f.value}
              onPress={() => setStatusFilter(f.value)}
            />
          ))}
        </ScrollView>
      </View>
      {body}

      <Sheet
        visible={sheetOpen}
        title={selectedOrder?.orderNumber ?? ''}
        onClose={() => setSheetOpen(false)}
      >
        {selectedOrder && to ? (
          <View style={{ gap: spacing.lg }}>
            <AppBadge {...STATUS_BADGE[selectedOrder.status]} />
            <View style={{ flexDirection: 'row', gap: spacing.md }}>
              <MapPin size={19} color={colors.text} strokeWidth={1.7} />
              <View style={{ flex: 1 }}>
                <AppText weight="600">{to.name}</AppText>
                <AppText variant="bodySm" tone="muted">
                  {[to.line1, to.line2, to.city, to.state]
                    .filter(Boolean)
                    .join(', ')}{' '}
                  {to.postalCode}
                </AppText>
                {to.phone ? (
                  <AppText variant="bodySm" tone="muted" selectable>
                    {to.phone}
                  </AppText>
                ) : null}
              </View>
            </View>

            <View style={{ gap: spacing.md }}>
              {selectedOrder.items.map(it => (
                <View
                  key={it.sku}
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: spacing.md,
                  }}
                >
                  <ProductImage
                    uri={it.imageUrl}
                    title={it.title}
                    iconSize={20}
                    style={{ width: 44, height: 50, borderRadius: radius.sm }}
                  />
                  <View style={{ flex: 1 }}>
                    <AppText numberOfLines={1}>{it.title}</AppText>
                    <AppText variant="caption" tone="muted">
                      {it.sku} · Qty {it.quantity}
                    </AppText>
                  </View>
                  <AppText weight="600">
                    {formatMoney(it.subtotal, store)}
                  </AppText>
                </View>
              ))}
              <View
                style={{
                  flexDirection: 'row',
                  justifyContent: 'space-between',
                  paddingTop: spacing.md,
                  borderTopWidth: 1,
                  borderTopColor: colors.border,
                }}
              >
                <AppText variant="h3">Total</AppText>
                <AppText variant="h3">
                  {formatMoney(selectedOrder.pricing.grandTotal, store)}
                </AppText>
              </View>
            </View>

            {nextStatuses.length > 0 ? (
              <View style={{ gap: spacing.md }}>
                <AppInput
                  label="Tracking number (optional)"
                  icon={Truck}
                  value={trackingNumber}
                  onChangeText={setTrackingNumber}
                  autoCapitalize="characters"
                  containerStyle={{ marginBottom: 0 }}
                />
                {error ? (
                  <AppText
                    variant="bodySm"
                    tone="error"
                    accessibilityLiveRegion="polite"
                  >
                    {error}
                  </AppText>
                ) : null}
                {nextStatuses.map((next, i) => (
                  <AppButton
                    key={next}
                    label={STATUS_ACTION[next]}
                    loading={updatingTo === next}
                    disabled={updatingTo !== null && updatingTo !== next}
                    variant={
                      next === 'cancelled'
                        ? 'danger'
                        : i === 0
                        ? 'primary'
                        : 'outline'
                    }
                    onPress={() => void updateStatus(next)}
                    fullWidth
                  />
                ))}
              </View>
            ) : null}
          </View>
        ) : null}
      </Sheet>
    </AppScreen>
  );
}
