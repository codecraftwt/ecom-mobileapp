import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Modal,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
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

export function OrdersScreen() {
  const { colors, store } = useTheme();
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
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={styles.filterRow}>
        {STATUS_FILTERS.map((f) => {
          const active = statusFilter === f.value;
          return (
            <TouchableOpacity
              key={f.label}
              onPress={() => setStatusFilter(f.value)}
              style={[
                styles.chip,
                {
                  borderColor: active ? colors.primary : colors.border,
                  backgroundColor: active ? colors.primary : colors.surface,
                },
              ]}
            >
              <Text
                style={{
                  fontSize: 12,
                  fontWeight: '600',
                  color: active ? colors.primaryForeground : colors.textMuted,
                }}
              >
                {f.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      {error ? <Text style={{ color: colors.error, marginBottom: 8 }}>{error}</Text> : null}

      {loading ? (
        <ActivityIndicator color={colors.primary} style={{ marginTop: 24 }} />
      ) : (
        <FlatList
          data={orders}
          keyExtractor={(item) => item._id}
          contentContainerStyle={{ gap: 10, paddingBottom: 20 }}
          ListEmptyComponent={
            <Text style={{ color: colors.textMuted, textAlign: 'center', marginTop: 32 }}>
              No orders found.
            </Text>
          }
          renderItem={({ item }) => (
            <TouchableOpacity
              onPress={() => {
                setSelectedOrder(item);
                setTrackingNumber(item.fulfillment.trackingNumber || '');
              }}
              style={[
                styles.card,
                { backgroundColor: colors.surface, borderColor: colors.border },
              ]}
            >
              <View style={styles.rowBetween}>
                <Text style={[styles.orderNo, { color: colors.text }]}>{item.orderNumber}</Text>
                <Text style={{ color: colors.primary, fontWeight: '700', textTransform: 'capitalize' }}>
                  {item.status}
                </Text>
              </View>
              <Text style={{ color: colors.textMuted, fontSize: 13, marginTop: 4 }}>
                {item.customer?.name || item.shippingAddress.name} · {item.items.length} item(s)
              </Text>
              <Text style={{ color: colors.text, fontWeight: '700', marginTop: 6 }}>
                {currency}
                {item.pricing.grandTotal.toFixed(2)}
              </Text>
            </TouchableOpacity>
          )}
        />
      )}

      <Modal visible={Boolean(selectedOrder)} transparent animationType="slide">
        <View style={styles.modalBackdrop}>
          <View
            style={[
              styles.modalCard,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}
          >
            <Text style={[styles.modalTitle, { color: colors.text }]}>
              {selectedOrder?.orderNumber} ({selectedOrder?.status})
            </Text>
            <Text style={{ color: colors.textMuted, fontSize: 13, marginBottom: 10 }}>
              {selectedOrder?.shippingAddress.name} · {selectedOrder?.shippingAddress.city},{' '}
              {selectedOrder?.shippingAddress.state}
            </Text>

            {selectedOrder?.items.map((it) => (
              <View key={it.sku} style={styles.rowBetween}>
                <Text style={{ color: colors.text, fontSize: 13 }}>
                  {it.title} × {it.quantity}
                </Text>
                <Text style={{ color: colors.text, fontWeight: '600', fontSize: 13 }}>
                  {currency}
                  {it.subtotal.toFixed(2)}
                </Text>
              </View>
            ))}

            {selectedOrder && NEXT_STATUSES[selectedOrder.status].length > 0 ? (
              <View style={{ marginTop: 14, gap: 8 }}>
                <TextInput
                  value={trackingNumber}
                  onChangeText={setTrackingNumber}
                  placeholder="Tracking # (optional)"
                  placeholderTextColor={colors.textMuted}
                  style={[
                    styles.input,
                    { backgroundColor: colors.background, borderColor: colors.border, color: colors.text },
                  ]}
                />

                <View style={styles.actionRow}>
                  {NEXT_STATUSES[selectedOrder.status].map((next) => (
                    <TouchableOpacity
                      key={next}
                      disabled={updating}
                      onPress={() => void updateStatus(next)}
                      style={[
                        styles.actionBtn,
                        {
                          borderColor: next === 'cancelled' ? colors.error : colors.primary,
                        },
                      ]}
                    >
                      <Text
                        style={{
                          color: next === 'cancelled' ? colors.error : colors.primary,
                          fontWeight: '600',
                          textTransform: 'capitalize',
                          fontSize: 12,
                        }}
                      >
                        {next}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>
            ) : null}

            <TouchableOpacity
              onPress={() => setSelectedOrder(null)}
              style={[styles.closeBtn, { backgroundColor: colors.primary }]}
            >
              <Text style={{ color: colors.primaryForeground, fontWeight: '600' }}>Close</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 16 },
  filterRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginBottom: 12 },
  chip: { borderWidth: 1, borderRadius: 999, paddingHorizontal: 10, paddingVertical: 5 },
  card: { borderWidth: 1, borderRadius: 12, padding: 14 },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  orderNo: { fontSize: 15, fontWeight: '700' },
  modalBackdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' },
  modalCard: { borderTopLeftRadius: 20, borderTopRightRadius: 20, borderWidth: 1, padding: 20 },
  modalTitle: { fontSize: 18, fontWeight: '700', marginBottom: 4 },
  input: { borderWidth: 1, borderRadius: 8, paddingHorizontal: 12, paddingVertical: 8, fontSize: 14 },
  actionRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  actionBtn: { borderWidth: 1, borderRadius: 8, paddingHorizontal: 12, paddingVertical: 8 },
  closeBtn: { borderRadius: 8, paddingVertical: 12, alignItems: 'center', marginTop: 14 },
});
