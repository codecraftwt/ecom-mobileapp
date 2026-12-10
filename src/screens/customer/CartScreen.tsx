import { CheckCircle2, MapPin, Minus, Plus, ShoppingCart, Tag } from 'lucide-react-native';
import React, { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Alert, TouchableOpacity, View } from 'react-native';
import {
  AppButton,
  AppCard,
  AppInput,
  AppScreen,
  AppText,
  EmptyState,
} from '../../components/ui';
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
  const { colors, store, spacing, radius } = useTheme();
  const user = useAuthStore((s) => s.user);
  const currency = store?.currencySymbol || '$';

  const [items, setItems] = useState<CartItem[]>([]);
  const [subtotal, setSubtotal] = useState(0);
  const [loading, setLoading] = useState(false);
  const [checkingOut, setCheckingOut] = useState(false);

  const [couponCode, setCouponCode] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<'cod' | 'stripe' | 'razorpay'>('cod');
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
            paymentMethod,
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
      <AppScreen>
        <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
          <ActivityIndicator color={colors.primary} />
        </View>
      </AppScreen>
    );
  }

  if (items.length === 0) {
    return (
      <AppScreen>
        <EmptyState
          icon={ShoppingCart}
          title="Your cart is empty"
          message="Explore the Shop tab to add products to your cart."
        />
      </AppScreen>
    );
  }

  return (
    <AppScreen scroll contentContainerStyle={{ gap: spacing.md }}>
      {items.map((item) => (
        <AppCard
          key={item.sku}
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: spacing.md,
          }}
        >
          <View style={{ flex: 1 }}>
            <AppText variant="body" weight="600">
              {item.title}
            </AppText>
            <AppText variant="caption" tone="muted">
              {item.variantTitle} · {currency}
              {item.price.toFixed(2)}
            </AppText>
          </View>

          <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm }}>
            <AppButton
              label=""
              icon={Minus}
              size="sm"
              variant="outline"
              onPress={() => void updateQty(item, item.quantity - 1)}
            />
            <AppText variant="h3">{item.quantity}</AppText>
            <AppButton
              label=""
              icon={Plus}
              size="sm"
              variant="outline"
              onPress={() => void updateQty(item, item.quantity + 1)}
            />
          </View>
        </AppCard>
      ))}

      <AppCard style={{ gap: spacing.sm }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm }}>
          <MapPin size={16} color={colors.primary} />
          <AppText variant="h3">Shipping & Payment</AppText>
        </View>

        <AppInput
          label="Street Address"
          value={line1}
          onChangeText={setLine1}
          containerStyle={{ marginBottom: spacing.xs }}
        />

        <View style={{ flexDirection: 'row', gap: spacing.sm }}>
          <AppInput
            label="City"
            value={city}
            onChangeText={setCity}
            containerStyle={{ flex: 1, marginBottom: spacing.xs }}
          />
          <AppInput
            label="State"
            value={stateName}
            onChangeText={setStateName}
            containerStyle={{ flex: 1, marginBottom: spacing.xs }}
          />
        </View>

        <View style={{ flexDirection: 'row', gap: spacing.sm }}>
          <AppInput
            label="Postal Code"
            value={postalCode}
            onChangeText={setPostalCode}
            containerStyle={{ flex: 1, marginBottom: spacing.xs }}
          />
          <AppInput
            label="Country"
            value={country}
            onChangeText={setCountry}
            containerStyle={{ flex: 1, marginBottom: spacing.xs }}
          />
        </View>

        <AppInput
          label="Promo Code (optional)"
          icon={Tag}
          value={couponCode}
          onChangeText={setCouponCode}
          autoCapitalize="characters"
          placeholder="SAVE20"
          containerStyle={{ marginBottom: spacing.xs }}
        />

        <AppText variant="bodySm" weight="600" style={{ marginTop: spacing.xs }}>
          Payment Method
        </AppText>
        <View style={{ flexDirection: 'row', gap: spacing.sm }}>
          {(['cod', 'stripe', 'razorpay'] as const).map((method) => {
            const active = paymentMethod === method;
            return (
              <TouchableOpacity
                key={method}
                onPress={() => setPaymentMethod(method)}
                style={{
                  flex: 1,
                  paddingVertical: spacing.sm,
                  borderRadius: radius.sm,
                  borderWidth: 1,
                  borderColor: active ? colors.primary : colors.border,
                  backgroundColor: active ? colors.primary : colors.background,
                  alignItems: 'center',
                }}
              >
                <AppText
                  variant="caption"
                  weight="600"
                  tone={active ? 'primaryForeground' : 'muted'}
                  style={{ textTransform: 'uppercase' }}
                >
                  {method}
                </AppText>
              </TouchableOpacity>
            );
          })}
        </View>

        <View
          style={{
            flexDirection: 'row',
            justifyContent: 'space-between',
            borderTopWidth: 1,
            borderTopColor: colors.border,
            paddingTop: spacing.md,
            marginTop: spacing.sm,
          }}
        >
          <AppText variant="h3">Subtotal</AppText>
          <AppText variant="h2" tone="primary">
            {currency}
            {subtotal.toFixed(2)}
          </AppText>
        </View>

        <AppButton
          label={`Place Order (${paymentMethod.toUpperCase()})`}
          icon={CheckCircle2}
          loading={checkingOut}
          onPress={() => void placeOrder()}
          fullWidth
          size="lg"
        />
      </AppCard>
    </AppScreen>
  );
}
