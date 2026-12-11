import {
  ChevronRight,
  Mail,
  MapPin,
  Package,
  Truck,
} from 'lucide-react-native';
import React from 'react';
import { Linking, Pressable, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  OrderTracker,
  PriceSummary,
  ProductImage,
} from '../../components/commerce';
import {
  AppBadge,
  AppButton,
  AppCard,
  AppScreen,
  AppText,
  IconTile,
  ScreenHeader,
  SectionTitle,
} from '../../components/ui';
import { useNavStore } from '../../navigation/useNavStore';
import { fetchProduct } from '../../stores/useCatalogStore';
import { useOrdersStore } from '../../stores/useOrdersStore';
import { toast } from '../../stores/useToastStore';
import { useTheme } from '../../theme/ThemeProvider';
import { Order, OrderItem } from '../../types/platform';
import { errorMessage } from '../../utils/errors';
import { formatDateTime, formatMoney } from '../../utils/format';
import { ORDER_STATUS, PAYMENT_LABEL } from '../../utils/orderStatus';

const PAYMENT_STATUS = {
  pending: 'Payment due',
  paid: 'Paid',
  failed: 'Payment failed',
  refunded: 'Refunded',
  partially_refunded: 'Partly refunded',
};

export function OrderDetailScreen({ order: initial }: { order: Order }) {
  const { colors, tints, store, spacing, radius } = useTheme();
  const insets = useSafeAreaInsets();
  const push = useNavStore(s => s.push);
  const pop = useNavStore(s => s.pop);
  const load = useOrdersStore(s => s.load);
  // Follows the store so pulling to refresh moves the tracker along.
  const order =
    useOrdersStore(s => s.orders.find(o => o._id === initial._id)) ?? initial;

  const status = ORDER_STATUS[order.status];
  const { pricing, shippingAddress: to, fulfillment, payment } = order;

  async function openItem(item: OrderItem) {
    if (!item.product) return;
    try {
      push({ name: 'product', product: await fetchProduct(item.product) });
    } catch (err) {
      toast.error(errorMessage(err));
    }
  }

  return (
    <AppScreen
      scroll
      onRefresh={load}
      header={
        <ScreenHeader
          tinted
          title={order.orderNumber}
          subtitle={
            order.createdAt
              ? `Placed ${formatDateTime(order.createdAt)}`
              : undefined
          }
          onBack={pop}
        />
      }
      contentContainerStyle={{
        gap: spacing.md,
        paddingBottom: insets.bottom + spacing.lg,
      }}
    >
      <AppCard style={{ gap: spacing.lg }}>
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            gap: spacing.md,
          }}
        >
          <IconTile icon={Package} size={44} />
          <View style={{ flex: 1, gap: 4 }}>
            <AppBadge label={status.label} tone={status.tone} />
            <AppText variant="h3">{status.message}</AppText>
          </View>
        </View>
        <OrderTracker order={order} />
        {fulfillment?.trackingNumber ? (
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              gap: spacing.md,
              padding: spacing.md,
              borderRadius: radius.md,
              backgroundColor: tints.cream,
            }}
          >
            <IconTile icon={Truck} />
            <View style={{ flex: 1 }}>
              <AppText variant="caption" tone="muted">
                {fulfillment.carrier || 'Tracking number'}
              </AppText>
              <AppText weight="600" selectable>
                {fulfillment.trackingNumber}
              </AppText>
            </View>
          </View>
        ) : null}
      </AppCard>

      <AppCard style={{ gap: spacing.md }}>
        <SectionTitle>Items</SectionTitle>
        {order.items.map(item => (
          <Pressable
            key={item.sku}
            onPress={() => void openItem(item)}
            disabled={!item.product}
            accessibilityRole="button"
            accessibilityLabel={`View ${item.title}`}
            style={({ pressed }) => ({
              flexDirection: 'row',
              alignItems: 'center',
              gap: spacing.md,
              padding: spacing.sm,
              borderRadius: radius.md,
              backgroundColor: tints.sunken,
              opacity: pressed ? 0.6 : 1,
            })}
          >
            <ProductImage
              uri={item.imageUrl}
              title={item.title}
              iconSize={26}
              style={{
                width: 60,
                height: 60,
                borderRadius: radius.sm,
                backgroundColor: colors.surface,
              }}
            />
            <View style={{ flex: 1, gap: 2 }}>
              <AppText weight="600" numberOfLines={2}>
                {item.title}
              </AppText>
              <AppText variant="caption" tone="muted">
                {[
                  item.variantTitle !== 'Default' ? item.variantTitle : null,
                  `Qty ${item.quantity}`,
                ]
                  .filter(Boolean)
                  .join(' · ')}
              </AppText>
              <AppText variant="bodySm" weight="600">
                {formatMoney(item.subtotal, store)}
              </AppText>
            </View>
            {item.product ? (
              <ChevronRight size={18} color={colors.textMuted} />
            ) : null}
          </Pressable>
        ))}
      </AppCard>

      <AppCard style={{ gap: spacing.md }}>
        <SectionTitle>Delivery address</SectionTitle>
        <View style={{ flexDirection: 'row', gap: spacing.md }}>
          <IconTile icon={MapPin} />
          <View style={{ flex: 1 }}>
            <AppText weight="600">{to.name}</AppText>
            <AppText variant="bodySm" tone="muted">
              {[to.line1, to.line2, to.city, to.state]
                .filter(Boolean)
                .join(', ')}{' '}
              {to.postalCode}
            </AppText>
            {to.phone ? (
              <AppText variant="bodySm" tone="muted">
                {to.phone}
              </AppText>
            ) : null}
          </View>
        </View>
      </AppCard>

      <AppCard style={{ gap: spacing.md }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
          <SectionTitle>Payment</SectionTitle>
          {payment ? (
            <AppBadge
              label={PAYMENT_STATUS[payment.status]}
              tone={payment.status === 'paid' ? 'success' : 'neutral'}
            />
          ) : null}
        </View>
        <PriceSummary
          lines={[
            ...(payment
              ? [{ label: 'Method', text: PAYMENT_LABEL[payment.method] }]
              : []),
            ...(pricing.subtotal !== undefined
              ? [{ label: 'Subtotal', amount: pricing.subtotal }]
              : []),
            ...(pricing.discountTotal
              ? [
                  {
                    label: 'Promo discount',
                    amount: -pricing.discountTotal,
                    tone: 'success' as const,
                  },
                ]
              : []),
            ...(pricing.taxTotal
              ? [{ label: 'Tax', amount: pricing.taxTotal }]
              : []),
            pricing.shippingTotal
              ? { label: 'Delivery', amount: pricing.shippingTotal }
              : { label: 'Delivery', text: 'Free', tone: 'success' as const },
          ]}
          totalLabel="Total"
          total={pricing.grandTotal}
        />
      </AppCard>

      {store?.supportEmail ? (
        <AppButton
          label="Get help with this order"
          icon={Mail}
          variant="outline"
          fullWidth
          onPress={() => {
            const subject = encodeURIComponent(
              `Help with order ${order.orderNumber}`,
            );
            Linking.openURL(
              `mailto:${store.supportEmail}?subject=${subject}`,
            ).catch(() => toast.info(`Email us at ${store.supportEmail}`));
          }}
        />
      ) : null}
    </AppScreen>
  );
}
