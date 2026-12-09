import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { ApiClientError, apiFetch } from '../../services/api';
import { useAuthStore } from '../../stores/useAuthStore';
import { useTheme } from '../../theme/ThemeProvider';

interface CartItem {
  productId: string;
  title: string;
  sku: string;
  variantTitle: string;
  price: number;
  quantity: number;
  subtotal: number;
}

export function CartScreen({ onOrderPlaced }: { onOrderPlaced: () => void }) {
  const { colors, store } = useTheme();
  const user = useAuthStore((s) => s.user);
  const currency = store?.currencySymbol || '$';

  const [items, setItems] = useState<CartItem[]>([]);
  const [subtotal, setSubtotal] = useState(0);
  const [loading, setLoading] = useState(false);
  const [checkingOut, setCheckingOut] = useState(false);

  const [couponCode, setCouponCode] = useState('');
  const [line1, setLine1] = useState('123 Main Street');
  const [city, setCity] = useState('Austin');
  const [stateName, setStateName] = useState('TX');
  const [postalCode, setPostalCode] = useState('78701');
  const [country, setCountry] = useState('US');

  const loadCart = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiFetch<{
        success: boolean;
        data: { items: CartItem[]; subtotal: number };
      }>('/storefront/cart');
      setItems(res.data.items);
      setSubtotal(res.data.subtotal);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadCart();
  }, [loadCart]);

  async function updateQty(item: CartItem, nextQty: number) {
    try {
      const res = await apiFetch<{
        success: boolean;
        data: { items: CartItem[]; subtotal: number };
      }>('/storefront/cart', {
        method: 'PUT',
        body: JSON.stringify({
          productId: item.productId,
          sku: item.sku,
          quantity: Math.max(0, nextQty),
        }),
      });
      setItems(res.data.items);
      setSubtotal(res.data.subtotal);
    } catch (err) {
      Alert.alert('Error', err instanceof ApiClientError ? err.message : 'Unable to update cart');
    }
  }

  async function placeOrder() {
    setCheckingOut(true);
    try {
      const res = await apiFetch<{ success: boolean; data: { orderNumber: string } }>(
        '/storefront/checkout',
        {
          method: 'POST',
          body: JSON.stringify({
            shippingAddress: {
              name: user?.name || 'Customer',
              line1,
              city,
              state: stateName,
              postalCode,
              country,
            },
            paymentMethod: 'cod',
            couponCode: couponCode.trim() || undefined,
          }),
        },
      );
      Alert.alert('Order Placed!', `Order ${res.data.orderNumber} has been confirmed.`);
      setItems([]);
      setSubtotal(0);
      onOrderPlaced();
    } catch (err) {
      Alert.alert('Checkout Failed', err instanceof ApiClientError ? err.message : 'Try again');
    } finally {
      setCheckingOut(false);
    }
  }

  if (loading) {
    return (
      <View style={[styles.center, { backgroundColor: colors.background }]}>
        <ActivityIndicator color={colors.primary} />
      </View>
    );
  }

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: colors.background }}
      contentContainerStyle={styles.container}
    >
      {items.length === 0 ? (
        <Text style={{ color: colors.textMuted, textAlign: 'center', marginTop: 40 }}>
          Your cart is empty. Browse Shop to add items!
        </Text>
      ) : (
        <>
          {items.map((item) => (
            <View
              key={item.sku}
              style={[
                styles.card,
                { backgroundColor: colors.surface, borderColor: colors.border },
              ]}
            >
              <View style={{ flex: 1 }}>
                <Text style={{ color: colors.text, fontWeight: '600' }}>{item.title}</Text>
                <Text style={{ color: colors.textMuted, fontSize: 12 }}>
                  {item.variantTitle} · {currency}
                  {item.price.toFixed(2)}
                </Text>
              </View>
              <View style={styles.qtyRow}>
                <TouchableOpacity
                  onPress={() => void updateQty(item, item.quantity - 1)}
                  style={[styles.qtyBtn, { borderColor: colors.border }]}
                >
                  <Text style={{ color: colors.text }}>-</Text>
                </TouchableOpacity>
                <Text style={{ color: colors.text, fontWeight: '700' }}>{item.quantity}</Text>
                <TouchableOpacity
                  onPress={() => void updateQty(item, item.quantity + 1)}
                  style={[styles.qtyBtn, { borderColor: colors.border }]}
                >
                  <Text style={{ color: colors.text }}>+</Text>
                </TouchableOpacity>
              </View>
            </View>
          ))}

          <View
            style={[
              styles.card,
              {
                backgroundColor: colors.surface,
                borderColor: colors.border,
                flexDirection: 'column',
                alignItems: 'stretch',
                gap: 8,
              },
            ]}
          >
            <Text style={{ color: colors.text, fontWeight: '700' }}>Shipping & Promo</Text>
            <TextInput
              value={line1}
              onChangeText={setLine1}
              placeholder="Street address"
              placeholderTextColor={colors.textMuted}
              style={[styles.input, { borderColor: colors.border, color: colors.text }]}
            />
            <View style={{ flexDirection: 'row', gap: 8 }}>
              <TextInput
                value={city}
                onChangeText={setCity}
                placeholder="City"
                placeholderTextColor={colors.textMuted}
                style={[styles.input, { flex: 1, borderColor: colors.border, color: colors.text }]}
              />
              <TextInput
                value={stateName}
                onChangeText={setStateName}
                placeholder="State"
                placeholderTextColor={colors.textMuted}
                style={[styles.input, { flex: 1, borderColor: colors.border, color: colors.text }]}
              />
            </View>
            <View style={{ flexDirection: 'row', gap: 8 }}>
              <TextInput
                value={postalCode}
                onChangeText={setPostalCode}
                placeholder="Postal Code"
                placeholderTextColor={colors.textMuted}
                style={[styles.input, { flex: 1, borderColor: colors.border, color: colors.text }]}
              />
              <TextInput
                value={country}
                onChangeText={setCountry}
                placeholder="Country"
                placeholderTextColor={colors.textMuted}
                style={[styles.input, { flex: 1, borderColor: colors.border, color: colors.text }]}
              />
            </View>
            <TextInput
              value={couponCode}
              onChangeText={setCouponCode}
              autoCapitalize="characters"
              placeholder="Coupon code (optional)"
              placeholderTextColor={colors.textMuted}
              style={[styles.input, { borderColor: colors.border, color: colors.text }]}
            />

            <View style={styles.totalRow}>
              <Text style={{ color: colors.text, fontWeight: '700', fontSize: 16 }}>Subtotal</Text>
              <Text style={{ color: colors.primary, fontWeight: '700', fontSize: 16 }}>
                {currency}
                {subtotal.toFixed(2)}
              </Text>
            </View>

            <TouchableOpacity
              disabled={checkingOut}
              onPress={() => void placeOrder()}
              style={[styles.checkoutBtn, { backgroundColor: colors.primary }]}
            >
              <Text style={{ color: colors.primaryForeground, fontWeight: '700' }}>
                {checkingOut ? 'Placing Order...' : 'Place Order (COD)'}
              </Text>
            </TouchableOpacity>
          </View>
        </>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  container: { padding: 16, gap: 12 },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: 12,
    padding: 14,
  },
  qtyRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  qtyBtn: {
    borderWidth: 1,
    borderRadius: 6,
    width: 28,
    height: 28,
    alignItems: 'center',
    justifyContent: 'center',
  },
  input: { borderWidth: 1, borderRadius: 8, paddingHorizontal: 10, paddingVertical: 8, fontSize: 14 },
  totalRow: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 6 },
  checkoutBtn: { borderRadius: 8, paddingVertical: 12, alignItems: 'center', marginTop: 4 },
});
