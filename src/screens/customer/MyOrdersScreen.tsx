import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { apiFetch } from '../../services/api';
import { useTheme } from '../../theme/ThemeProvider';
import { Order } from '../../types/platform';

export function MyOrdersScreen() {
  const { colors, store } = useTheme();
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
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={styles.headerRow}>
        <Text style={[styles.heading, { color: colors.text }]}>My Orders</Text>
        <TouchableOpacity onPress={() => void loadOrders()}>
          <Text style={{ color: colors.primary, fontWeight: '600' }}>Refresh</Text>
        </TouchableOpacity>
      </View>

      {loading ? (
        <ActivityIndicator color={colors.primary} style={{ marginTop: 24 }} />
      ) : (
        <FlatList
          data={orders}
          keyExtractor={(item) => item._id}
          contentContainerStyle={{ gap: 10, paddingBottom: 20 }}
          ListEmptyComponent={
            <Text style={{ color: colors.textMuted, textAlign: 'center', marginTop: 32 }}>
              You haven&apos;t placed any orders yet.
            </Text>
          }
          renderItem={({ item }) => (
            <View
              style={[
                styles.card,
                { backgroundColor: colors.surface, borderColor: colors.border },
              ]}
            >
              <View style={styles.rowBetween}>
                <Text style={{ color: colors.text, fontWeight: '700' }}>{item.orderNumber}</Text>
                <Text
                  style={{
                    color: colors.primary,
                    fontWeight: '700',
                    textTransform: 'capitalize',
                  }}
                >
                  {item.status}
                </Text>
              </View>
              <Text style={{ color: colors.textMuted, fontSize: 12, marginTop: 4 }}>
                {item.items.map((i) => `${i.title} × ${i.quantity}`).join(', ')}
              </Text>
              <Text style={{ color: colors.text, fontWeight: '700', marginTop: 6 }}>
                Total: {currency}
                {item.pricing.grandTotal.toFixed(2)}
              </Text>
            </View>
          )}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 16 },
  headerRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 12 },
  heading: { fontSize: 20, fontWeight: '700' },
  card: { borderWidth: 1, borderRadius: 12, padding: 14 },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between' },
});
