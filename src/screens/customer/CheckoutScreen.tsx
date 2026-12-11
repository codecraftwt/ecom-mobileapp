import {
  Banknote,
  type LucideIcon,
  MapPin,
  ShoppingBag,
  TicketPercent,
  Wallet,
} from 'lucide-react-native';
import React, { useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import RazorpayCheckout from 'react-native-razorpay';
import { PriceSummary, ProductImage } from '../../components/commerce';
import {
  AppButton,
  AppCard,
  AppInput,
  AppScreen,
  AppText,
  EmptyState,
  ScreenHeader,
  IconTile,
  SectionTitle,
  StickyFooter,
} from '../../components/ui';
import { useNavStore } from '../../navigation/useNavStore';
import { apiFetch, ApiClientError } from '../../services/api';
import { cartKey, selectCartCount, useCartStore } from '../../stores/useCartStore';
import { useCatalogStore } from '../../stores/useCatalogStore';
import { useOrdersStore } from '../../stores/useOrdersStore';
import { useShopper } from '../../stores/useShopperStore';
import { toast } from '../../stores/useToastStore';
import { useTheme } from '../../theme/ThemeProvider';
import { Order, PaymentMethod } from '../../types/platform';
import { deliveryFee } from '../../utils/delivery';
import { errorMessage } from '../../utils/errors';
import { formatMoney, plural } from '../../utils/format';
import { PAYMENT_LABEL } from '../../utils/orderStatus';

const PAYMENT_OPTIONS: Array<{
  method: PaymentMethod;
  flag: 'codEnabled' | 'razorpayEnabled';
  icon: LucideIcon;
  hint: string;
}> = [
  { method: 'cod', flag: 'codEnabled', icon: Banknote, hint: 'Pay when your order arrives' },
  { method: 'razorpay', flag: 'razorpayEnabled', icon: Wallet, hint: 'UPI, cards and net banking' },
];

export function CheckoutScreen() {
  const { colors, tints, store, spacing, radius } = useTheme();
  const push = useNavStore((s) => s.push);
  const pop = useNavStore((s) => s.pop);
  const resetTo = useNavStore((s) => s.resetTo);
  const { items, subtotal } = useCartStore();
  const count = useCartStore(selectCartCount);
  const address = useShopper((s) => s.addresses.find((a) => a.isDefault));

  const flags = store?.featureFlags;
  const methods = PAYMENT_OPTIONS.filter((o) => (flags ? flags[o.flag] : o.method === 'cod'));
  const [chosen, setChosen] = useState<PaymentMethod | null>(null);
  const method = chosen ?? methods[0]?.method;

  const [couponCode, setCouponCode] = useState('');
  const [couponError, setCouponError] = useState('');
  const [validatingCoupon, setValidatingCoupon] = useState(false);
  const [appliedCoupon, setAppliedCoupon] = useState<{
    code: string;
    discountAmount: number;
    freeShipping: boolean;
  } | null>(null);
  const [placing, setPlacing] = useState(false);

  const discountAmount = appliedCoupon?.discountAmount ?? 0;
  const taxable = Math.max(0, subtotal - discountAmount);
  const tax = store?.taxConfig;
  const taxAmount =
    tax?.enabled && !tax.pricesIncludeTax
      ? Number(((taxable * tax.ratePercent) / 100).toFixed(2))
      : 0;
  const delivery = appliedCoupon?.freeShipping ? 0 : deliveryFee(store, taxable);
  const total = Number((taxable + taxAmount + delivery).toFixed(2));
  const code = (appliedCoupon?.code || couponCode).trim();

  async function applyCoupon() {
    const trimmed = couponCode.trim().toUpperCase();
    if (!trimmed) {
      setCouponError('Enter a promo code first');
      return;
    }
    setValidatingCoupon(true);
    setCouponError('');
    try {
      const res = await apiFetch<{
        success: boolean;
        data: { code: string; discountAmount: number; freeShipping: boolean };
      }>('/storefront/coupons/validate', {
        method: 'POST',
        body: JSON.stringify({ code: trimmed, orderSubtotal: subtotal }),
      });
      setAppliedCoupon(res.data);
      setCouponCode(res.data.code);
      toast.success(`Applied ${res.data.code}`);
    } catch (err) {
      setAppliedCoupon(null);
      setCouponError(errorMessage(err));
    } finally {
      setValidatingCoupon(false);
    }
  }

  async function placeOrder() {
    if (!address || !method) return;
    setPlacing(true);
    setCouponError('');
    const shippingAddress = {
      name: address.name,
      phone: address.phone || undefined,
      line1: address.line1,
      line2: address.line2 || undefined,
      city: address.city,
      state: address.state,
      postalCode: address.postalCode,
      country: address.country,
    };

    try {
      if (method === 'cod') {
        const res = await apiFetch<{ success: boolean; data: Order }>('/storefront/checkout', {
          method: 'POST',
          body: JSON.stringify({
            shippingAddress,
            paymentMethod: 'cod',
            couponCode: code || undefined,
          }),
        });
        resetTo({ name: 'orderSuccess', order: res.data });
        useCartStore.getState().markOrdered();
        void useOrdersStore.getState().load();
        void useCatalogStore.getState().load();
        return;
      }

      // Razorpay flow: 1) Create pending Order + Razorpay order on server
      const initRes = await apiFetch<{
        success: boolean;
        data: {
          order: Order;
          razorpay: {
            keyId: string;
            orderId: string;
            amount: number;
            currency: string;
            name: string;
            description: string;
            prefill: { name: string; email: string; contact: string };
          };
        };
      }>('/storefront/payments/razorpay/order', {
        method: 'POST',
        body: JSON.stringify({
          shippingAddress,
          paymentMethod: 'razorpay',
          couponCode: code || undefined,
        }),
      });

      const { order: pendingOrder, razorpay: rzp } = initRes.data;

      // 2) Open native Razorpay Checkout sheet
      let rzpSuccess: {
        razorpay_payment_id: string;
        razorpay_order_id: string;
        razorpay_signature: string;
      };
      try {
        rzpSuccess = await RazorpayCheckout.open({
          key: rzp.keyId,
          amount: rzp.amount,
          currency: rzp.currency,
          name: rzp.name,
          description: rzp.description,
          order_id: rzp.orderId,
          prefill: rzp.prefill,
          theme: { color: colors.primary },
        });
      } catch (rzpErr: unknown) {
        const desc =
          typeof rzpErr === 'object' && rzpErr !== null && 'description' in rzpErr
            ? String((rzpErr as { description?: string }).description || 'Payment cancelled')
            : 'Payment cancelled';
        await apiFetch('/storefront/payments/razorpay/failure', {
          method: 'POST',
          body: JSON.stringify({ orderId: pendingOrder._id, reason: desc }),
        }).catch(() => {});
        void useCatalogStore.getState().load();
        toast.error(desc);
        setPlacing(false);
        return;
      }

      // 3) Verify HMAC-SHA256 signature on backend and finalize order
      const verifyRes = await apiFetch<{ success: boolean; data: Order }>(
        '/storefront/payments/razorpay/verify',
        {
          method: 'POST',
          body: JSON.stringify({
            orderId: pendingOrder._id,
            razorpayOrderId: rzpSuccess.razorpay_order_id,
            razorpayPaymentId: rzpSuccess.razorpay_payment_id,
            razorpaySignature: rzpSuccess.razorpay_signature,
          }),
        },
      );

      resetTo({ name: 'orderSuccess', order: verifyRes.data });
      useCartStore.getState().markOrdered();
      void useOrdersStore.getState().load();
      void useCatalogStore.getState().load();
    } catch (err) {
      const message = errorMessage(err);
      if (code && err instanceof ApiClientError && /coupon|minimum order/i.test(message)) {
        setCouponError(message);
      }
      toast.error(message);
      setPlacing(false);
    }
  }

  if (items.length === 0 && !placing) {
    return (
      <AppScreen header={<ScreenHeader title="Checkout" onBack={pop} />}>
        <EmptyState
          icon={ShoppingBag}
          title="Nothing to check out"
          message="Your bag is empty. Add something you like first."
          actionLabel="Start shopping"
          onAction={() => useNavStore.getState().openTab('shop')}
        />
      </AppScreen>
    );
  }

  return (
    <AppScreen
      scroll
      header={<ScreenHeader title="Checkout" onBack={pop} />}
      footer={
        <StickyFooter>
          <View style={{ flex: 1 }}>
            <AppText variant="h2">{formatMoney(total, store)}</AppText>
            <AppText variant="caption" tone="muted">
              {appliedCoupon ? `After ${appliedCoupon.code}` : 'Order total'}
            </AppText>
          </View>
          <AppButton
            label={address ? 'Place order' : 'Add address'}
            size="lg"
            loading={placing}
            disabled={Boolean(address) && !method}
            onPress={() => (address ? void placeOrder() : push({ name: 'addressForm' }))}
            style={{ flex: 1.3 }}
          />
        </StickyFooter>
      }
      contentContainerStyle={{ gap: spacing.md }}
    >
      <AppCard style={{ gap: spacing.md }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
          <SectionTitle>Deliver to</SectionTitle>
          {address ? (
            <Pressable
              hitSlop={12}
              accessibilityRole="button"
              accessibilityLabel="Change delivery address"
              onPress={() => push({ name: 'addresses' })}
            >
              <AppText variant="bodySm" weight="600" tone="primary">
                Change
              </AppText>
            </Pressable>
          ) : null}
        </View>
        {address ? (
          <View style={{ flexDirection: 'row', gap: spacing.md }}>
            <IconTile icon={MapPin} />
            <View style={{ flex: 1, gap: 2 }}>
              <AppText weight="600">
                {address.name} · {address.label}
              </AppText>
              <AppText variant="bodySm" tone="muted">
                {[address.line1, address.line2, address.city, address.state]
                  .filter(Boolean)
                  .join(', ')}{' '}
                {address.postalCode}, {address.country}
              </AppText>
              {address.phone ? (
                <AppText variant="bodySm" tone="muted">
                  {address.phone}
                </AppText>
              ) : null}
            </View>
          </View>
        ) : (
          <AppButton
            label="Add a delivery address"
            icon={MapPin}
            variant="soft"
            onPress={() => push({ name: 'addressForm' })}
            fullWidth
          />
        )}
      </AppCard>

      <AppCard padded={false} style={{ paddingVertical: spacing.lg, gap: spacing.md }}>
        <AppText variant="h3" style={{ paddingHorizontal: spacing.lg }}>
          {plural(count, 'item')}
        </AppText>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ paddingHorizontal: spacing.lg, gap: spacing.md }}
        >
          {items.map((item) => (
            <View key={cartKey(item.productId, item.sku)} style={{ width: 84, gap: 4 }}>
              <ProductImage
                uri={item.imageUrl}
                title={item.title}
                iconSize={28}
                style={{ width: 84, height: 96, borderRadius: radius.md }}
              />
              <AppText variant="caption" numberOfLines={1}>
                {item.title}
              </AppText>
              <AppText variant="caption" tone="muted">
                Qty {item.quantity}
              </AppText>
            </View>
          ))}
        </ScrollView>
      </AppCard>

      <AppCard style={{ gap: spacing.sm }}>
        <View style={{ marginBottom: spacing.xs }}>
          <SectionTitle>Payment</SectionTitle>
        </View>
        {methods.length === 0 ? (
          <AppText variant="bodySm" tone="error">
            This store isn't taking payments right now. Please try again later.
          </AppText>
        ) : null}
        {methods.map(({ method: value, icon: Icon, hint }) => {
          const selected = value === method;
          return (
            <Pressable
              key={value}
              onPress={() => setChosen(value)}
              accessibilityRole="radio"
              accessibilityLabel={`${PAYMENT_LABEL[value]}, ${hint}`}
              accessibilityState={{ checked: selected }}
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                gap: spacing.md,
                padding: spacing.md,
                borderRadius: radius.md,
                borderWidth: 1.5,
                borderColor: selected ? colors.text : colors.border,
                backgroundColor: selected ? tints.cream : colors.surface,
              }}
            >
              <Icon size={22} color={colors.text} strokeWidth={1.6} />
              <View style={{ flex: 1 }}>
                <AppText weight="600">{PAYMENT_LABEL[value]}</AppText>
                <AppText variant="caption" tone="muted">
                  {hint}
                </AppText>
              </View>
              <View
                style={{
                  width: 20,
                  height: 20,
                  borderRadius: 10,
                  borderWidth: selected ? 6 : 1.5,
                  borderColor: selected ? colors.text : colors.textMuted,
                }}
              />
            </Pressable>
          );
        })}
      </AppCard>

      {flags?.coupons ? (
        <AppCard style={{ gap: spacing.md }}>
          <SectionTitle>Promo code</SectionTitle>
          <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: spacing.sm }}>
            <AppInput
              icon={TicketPercent}
              value={couponCode}
              onChangeText={(value) => {
                setCouponCode(value);
                setCouponError('');
                if (appliedCoupon && value.trim().toUpperCase() !== appliedCoupon.code) {
                  setAppliedCoupon(null);
                }
              }}
              autoCapitalize="characters"
              autoCorrect={false}
              placeholder="Enter code"
              accessibilityLabel="Promo code"
              error={couponError}
              containerStyle={{ flex: 1, marginBottom: 0 }}
            />
            {appliedCoupon ? (
              <AppButton
                label="Remove"
                variant="outline"
                onPress={() => {
                  setAppliedCoupon(null);
                  setCouponCode('');
                  setCouponError('');
                }}
              />
            ) : (
              <AppButton
                label="Apply"
                variant="soft"
                loading={validatingCoupon}
                onPress={() => void applyCoupon()}
              />
            )}
          </View>
        </AppCard>
      ) : null}

      <AppCard style={{ gap: spacing.md }}>
        <SectionTitle>Order summary</SectionTitle>
        <PriceSummary
          lines={[
            { label: 'Subtotal', amount: subtotal },
            ...(discountAmount > 0
              ? [
                  {
                    label: `Promo (${appliedCoupon?.code})`,
                    amount: -discountAmount,
                    tone: 'success' as const,
                  },
                ]
              : []),
            ...(taxAmount > 0
              ? [{ label: `Tax (${tax?.ratePercent}%)`, amount: taxAmount }]
              : []),
            delivery > 0
              ? { label: 'Delivery', amount: delivery }
              : { label: 'Delivery', text: 'Free', tone: 'success' as const },
          ]}
          totalLabel="Total"
          total={total}
        />
      </AppCard>
    </AppScreen>
  );
}
