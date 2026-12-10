import { Package, RefreshCw } from 'lucide-react-native';
import React, { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, FlatList, TouchableOpacity, View } from 'react-native';
import {
  AppBadge,
  AppCard,
  AppScreen,
  AppText,
  type BadgeTone,
  EmptyState,
} from '../../components/ui';
import { apiFetch } from '../../services/api';
import { useTheme } from '../../theme/ThemeProvider';
import { Order, OrderStatus } from '../../types/platform';

const STATUS_TONE: Record<OrderStatus, BadgeTone> = {
  pending: 'warning',
  confirmed: 'primary',
  processing: 'primary',
  shipped: 'primary',
  delivered: 'success',
  cancelled: 'error',
  refunded: 'error',
};

export function MyOrdersScreen() {
  const { colors, store, spacing } = useTheme();
  const currency = store?.currencySymbol || '$';

  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(false);

  const loadOrders = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiFetch<{ success: boolean; data: Order[] }>('/storefront/orders');
      setOrders(res.data);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadOrders();
  }, [loadOrders]);

  return (
    <AppScreen>
      <View
        style={{
          flexDirection: 'row',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginBottom: spacing.md,
        }}
      >
        <AppText variant="h2">My Orders</AppText>
        <TouchableOpacity
          onPress={() => void loadOrders()}
          style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.xs }}
        >
          <RefreshCw size={14} color={colors.primary} />
          <AppText variant="bodySm" tone="primary" weight="600">
            Refresh
          </AppText>
        </TouchableOpacity>
      </View>

      {loading ? (
        <ActivityIndicator color={colors.primary} style={{ marginTop: spacing.xl }} />
      ) : (
        <FlatList
          data={orders}
          keyExtractor={(item) => item._id}
          contentContainerStyle={{ gap: spacing.md, paddingBottom: spacing.xl }}
          ListEmptyComponent={
            <EmptyState
              icon={Package}
              title="No orders yet"
              message="When you place an order, you can track its status here."
            />
          }
          renderItem={({ item }) => (
            <AppCard style={{ gap: spacing.xs }}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                <AppText variant="h3">{item.orderNumber}</AppText>
                <AppBadge label={item.status.toUpperCase()} tone={STATUS_TONE[item.status]} />
              </View>
              <AppText variant="bodySm" tone="muted">
                {item.items.map((i) => `${i.title} × ${i.quantity}`).join(', ')}
              </AppText>
              <AppText variant="h3" tone="primary" style={{ marginTop: spacing.xs }}>
                Total: {currency}
                {item.pricing.grandTotal.toFixed(2)}
              </AppText>
            </AppCard>
          )}
        />
      )}
    </AppScreen>
  );
}
