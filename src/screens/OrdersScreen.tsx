import { ClipboardList, Truck } from 'lucide-react-native';
import React, { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, FlatList, Modal, TouchableOpacity, View } from 'react-native';
import {
  AppBadge,
  AppButton,
  AppCard,
  AppInput,
  AppScreen,
  AppText,
  type BadgeTone,
  EmptyState,
} from '../components/ui';
import { ApiClientError, apiFetch } from '../services/api';
import { useTheme } from '../theme/ThemeProvider';
import { Order, OrderStatus } from '../types/platform';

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

const STATUS_TONE: Record<OrderStatus, BadgeTone> = {
  pending: 'warning',
  confirmed: 'primary',
  processing: 'primary',
  shipped: 'primary',
  delivered: 'success',
  cancelled: 'error',
  refunded: 'error',
};

export function OrdersScreen() {
  const { colors, store, spacing, radius } = useTheme();
  const currency = store?.currencySymbol || '$';

  const [statusFilter, setStatusFilter] = useState('');
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [trackingNumber, setTrackingNumber] = useState('');
  const [updating, setUpdating] = useState(false);

  const loadOrders = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = new URLSearchParams();
      if (statusFilter) params.set('status', statusFilter);
      const res = await apiFetch<{ success: boolean; data: { items: Order[] } }>(
        `/orders?${params.toString()}`,
      );
      setOrders(res.data.items);
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Failed to load orders');
    } finally {
      setLoading(false);
    }
  }, [statusFilter]);

  useEffect(() => {
    void loadOrders();
  }, [loadOrders]);

  async function updateStatus(nextStatus: OrderStatus) {
    if (!selectedOrder) return;
    setUpdating(true);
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
      setOrders((prev) => prev.map((o) => (o._id === res.data._id ? res.data : o)));
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Status update failed');
    } finally {
      setUpdating(false);
    }
  }

  return (
    <AppScreen>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm, marginBottom: spacing.md }}>
        {STATUS_FILTERS.map((f) => {
          const active = statusFilter === f.value;
          return (
            <TouchableOpacity
              key={f.label}
              onPress={() => setStatusFilter(f.value)}
              style={{
                borderWidth: 1,
                borderRadius: radius.full,
                paddingHorizontal: spacing.md,
                paddingVertical: spacing.xs + 2,
                borderColor: active ? colors.primary : colors.border,
                backgroundColor: active ? colors.primary : colors.surface,
              }}
            >
              <AppText
                variant="caption"
                weight="600"
                tone={active ? 'primaryForeground' : 'muted'}
              >
                {f.label}
              </AppText>
            </TouchableOpacity>
          );
        })}
      </View>

      {error ? (
        <AppText variant="bodySm" tone="error" style={{ marginBottom: spacing.sm }}>
          {error}
        </AppText>
      ) : null}

      {loading ? (
        <ActivityIndicator color={colors.primary} style={{ marginTop: spacing.xl }} />
      ) : (
        <FlatList
          data={orders}
          keyExtractor={(item) => item._id}
          contentContainerStyle={{ gap: spacing.md, paddingBottom: spacing.xl }}
          ListEmptyComponent={
            <EmptyState
              icon={ClipboardList}
              title="No orders found"
              message="Orders matching the selected status will appear here."
            />
          }
          renderItem={({ item }) => (
            <TouchableOpacity
              activeOpacity={0.85}
              onPress={() => {
                setSelectedOrder(item);
                setTrackingNumber(item.fulfillment.trackingNumber || '');
              }}
            >
              <AppCard style={{ gap: spacing.xs }}>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                  <AppText variant="h3">{item.orderNumber}</AppText>
                  <AppBadge label={item.status.toUpperCase()} tone={STATUS_TONE[item.status]} />
                </View>
                <AppText variant="bodySm" tone="muted">
                  {item.customer?.name || item.shippingAddress.name} · {item.items.length} item(s)
                </AppText>
                <AppText variant="h3" tone="primary" style={{ marginTop: spacing.xs }}>
                  {currency}
                  {item.pricing.grandTotal.toFixed(2)}
                </AppText>
              </AppCard>
            </TouchableOpacity>
          )}
        />
      )}

      <Modal visible={Boolean(selectedOrder)} transparent animationType="slide">
        <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' }}>
          <View
            style={{
              backgroundColor: colors.surface,
              borderTopLeftRadius: radius.lg,
              borderTopRightRadius: radius.lg,
              borderWidth: 1,
              borderColor: colors.border,
              padding: spacing.xl,
              gap: spacing.md,
            }}
          >
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
              <AppText variant="h2">{selectedOrder?.orderNumber}</AppText>
              {selectedOrder ? (
                <AppBadge
                  label={selectedOrder.status.toUpperCase()}
                  tone={STATUS_TONE[selectedOrder.status]}
                />
              ) : null}
            </View>

            <AppText variant="bodySm" tone="muted">
              {selectedOrder?.shippingAddress.name} · {selectedOrder?.shippingAddress.city},{' '}
              {selectedOrder?.shippingAddress.state}
            </AppText>

            <View style={{ gap: spacing.xs }}>
              {selectedOrder?.items.map((it) => (
                <View key={it.sku} style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                  <AppText variant="bodySm">
                    {it.title} × {it.quantity}
                  </AppText>
                  <AppText variant="bodySm" weight="600">
                    {currency}
                    {it.subtotal.toFixed(2)}
                  </AppText>
                </View>
              ))}
            </View>

            {selectedOrder && NEXT_STATUSES[selectedOrder.status].length > 0 ? (
              <View style={{ gap: spacing.sm }}>
                <AppInput
                  icon={Truck}
                  value={trackingNumber}
                  onChangeText={setTrackingNumber}
                  placeholder="Tracking # (optional)"
                  containerStyle={{ marginBottom: 0 }}
                />

                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm }}>
                  {NEXT_STATUSES[selectedOrder.status].map((next) => (
                    <AppButton
                      key={next}
                      label={next.toUpperCase()}
                      size="sm"
                      loading={updating}
                      variant={next === 'cancelled' ? 'danger' : 'outline'}
                      onPress={() => void updateStatus(next)}
                    />
                  ))}
                </View>
              </View>
            ) : null}

            <AppButton label="Close" onPress={() => setSelectedOrder(null)} fullWidth />
          </View>
        </View>
      </Modal>
    </AppScreen>
  );
}
