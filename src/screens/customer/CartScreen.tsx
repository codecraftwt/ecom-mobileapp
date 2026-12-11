import { Heart, ShoppingBag, Trash2, Truck } from 'lucide-react-native';
import React, { useState } from 'react';
import { Pressable, View } from 'react-native';
import { PriceRow, PriceSummary, ProductImage, Suggestions } from '../../components/commerce';
import {
  AppButton,
  AppCard,
  AppScreen,
  AppText,
  ConfirmSheet,
  EmptyState,
  ErrorState,
  IconButton,
  QuantityStepper,
  ScreenHeader,
  SectionTitle,
  SkeletonList,
  StickyFooter,
} from '../../components/ui';
import { useNavStore } from '../../navigation/useNavStore';
import { cartKey, selectCartCount, useCartStore } from '../../stores/useCartStore';
import { fetchProduct, useCatalogStore } from '../../stores/useCatalogStore';
import { useShopper, useShopperStore } from '../../stores/useShopperStore';
import { toast } from '../../stores/useToastStore';
import { useTheme } from '../../theme/ThemeProvider';
import { CartItem } from '../../types/platform';
import { deliveryFee } from '../../utils/delivery';
import { errorMessage } from '../../utils/errors';
import { formatMoney, plural } from '../../utils/format';
import { discountPercent } from '../../utils/product';

function BagLine({ item }: { item: CartItem }) {
  const { colors, radius, spacing } = useTheme();
  const push = useNavStore((s) => s.push);
  const pendingKey = useCartStore((s) => s.pendingKey);
  const setQuantity = useCartStore((s) => s.setQuantity);
  const product = useCatalogStore((s) => s.products.find((p) => p._id === item.productId));
  const saved = useShopper((s) => s.wishlist.some((p) => p._id === item.productId));
  const toggleWishlist = useShopperStore((s) => s.toggleWishlist);

  const variant = product?.variants.find((v) => v.sku === item.sku);
  const overStock = item.stockQty !== undefined && item.quantity > item.stockQty;

  async function changeQuantity(next: number) {
    try {
      await setQuantity(item.productId, item.sku, next);
      if (next === 0) {
        toast.success('Removed from your bag', {
          label: 'Undo',
          onPress: () => {
            setQuantity(item.productId, item.sku, item.quantity).catch((err) =>
              toast.error(errorMessage(err)),
            );
          },
        });
      }
    } catch (err) {
      toast.error(errorMessage(err));
    }
  }

  async function moveToWishlist() {
    try {
      const full = product ?? (await fetchProduct(item.productId));
      await setQuantity(item.productId, item.sku, 0);
      if (!saved) toggleWishlist(full);
      toast.success('Moved to your wishlist');
    } catch (err) {
      toast.error(errorMessage(err));
    }
  }

  async function openProduct() {
    try {
      push({ name: 'product', product: product ?? (await fetchProduct(item.productId)) });
    } catch (err) {
      toast.error(errorMessage(err));
    }
  }

  return (
    <AppCard padded={false} style={{ flexDirection: 'row', overflow: 'hidden' }}>
      <Pressable
        onPress={() => void openProduct()}
        accessibilityRole="button"
        accessibilityLabel={`View ${item.title}`}
        style={{ padding: spacing.md }}
      >
        <ProductImage
          uri={item.imageUrl}
          title={item.title}
          iconSize={32}
          style={{ width: 92, height: 112, borderRadius: radius.md }}
        />
      </Pressable>
      <View style={{ flex: 1, paddingVertical: spacing.md, paddingRight: spacing.md, gap: 4 }}>
        <AppText weight="600" numberOfLines={2}>
          {item.title}
        </AppText>
        {item.variantTitle !== 'Default' ? (
          <AppText variant="caption" tone="muted">
            {item.variantTitle}
          </AppText>
        ) : null}
        <PriceRow
          price={item.price}
          compareAtPrice={variant?.compareAtPrice}
          discount={discountPercent(variant)}
        />
        {overStock ? (
          <AppText variant="caption" tone="error">
            {item.stockQty === 0
              ? 'Sold out. Remove it to check out.'
              : `Only ${item.stockQty} left. Lower the quantity to check out.`}
          </AppText>
        ) : null}
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: spacing.sm,
            marginTop: spacing.xs,
          }}
        >
          <QuantityStepper
            min={0}
            value={item.quantity}
            max={item.stockQty}
            busy={pendingKey === cartKey(item.productId, item.sku)}
            onChange={(next) => void changeQuantity(next)}
          />
          <Pressable
            onPress={() => void moveToWishlist()}
            hitSlop={10}
            accessibilityRole="button"
            accessibilityLabel={`Move ${item.title} to wishlist`}
            style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}
          >
            <Heart size={15} color={colors.primary} />
            <AppText variant="caption" weight="600" tone="primary">
              Save for later
            </AppText>
          </Pressable>
        </View>
      </View>
    </AppCard>
  );
}

export function CartScreen() {
  const { colors, tints, store, radius, spacing } = useTheme();
  const push = useNavStore((s) => s.push);
  const openTab = useNavStore((s) => s.openTab);
  const { items, subtotal, status, load, clear } = useCartStore();
  const count = useCartStore(selectCartCount);
  const products = useCatalogStore((s) => s.products);
  const [confirmClear, setConfirmClear] = useState(false);

  const savings = items.reduce((sum, item) => {
    const variant = products
      .find((p) => p._id === item.productId)
      ?.variants.find((v) => v.sku === item.sku);
    return discountPercent(variant) > 0
      ? sum + (variant!.compareAtPrice! - variant!.price) * item.quantity
      : sum;
  }, 0);
  const delivery = deliveryFee(store, subtotal);
  const freeAbove = store?.shippingConfig?.freeAbove ?? 0;
  let deliveryNote = 'Delivery is free on this order';
  if (delivery > 0) {
    deliveryNote =
      freeAbove > 0
        ? `Add ${formatMoney(freeAbove - subtotal, store)} more for free delivery`
        : `Delivery costs ${formatMoney(delivery, store)}`;
  }
  const blocked = items.some((i) => i.stockQty !== undefined && i.quantity > i.stockQty);

  let body: React.ReactNode;
  if (status === 'error' && items.length === 0) {
    body = <ErrorState onRetry={() => void load()} />;
  } else if ((status === 'idle' || status === 'loading') && items.length === 0) {
    body = <SkeletonList rows={3} />;
  } else if (items.length === 0) {
    body = (
      <>
        <EmptyState
          icon={ShoppingBag}
          title="Your bag is empty"
          message="Things you add will wait for you here."
          actionLabel="Start shopping"
          onAction={() => openTab('shop')}
        />
        <Suggestions title="Start with these" />
      </>
    );
  } else {
    body = (
      <>
        <View
          style={{
            backgroundColor: tints.cream,
            flexDirection: 'row',
            alignItems: 'center',
            gap: spacing.md,
            paddingHorizontal: spacing.lg,
            paddingVertical: spacing.md,
            borderRadius: radius.lg,
          }}
        >
          <View
            style={{
              width: 36,
              height: 36,
              borderRadius: radius.sm,
              backgroundColor: colors.accent,
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Truck size={19} color="#1A1A1A" strokeWidth={2} />
          </View>
          <AppText weight="600" style={{ flex: 1 }}>
            {deliveryNote}
          </AppText>
        </View>
        {items.map((item) => (
          <BagLine key={cartKey(item.productId, item.sku)} item={item} />
        ))}
        <AppCard style={{ gap: spacing.md }}>
          <SectionTitle>Price details</SectionTitle>
          <PriceSummary
            lines={[
              ...(savings > 0
                ? [
                    { label: 'Original price', amount: subtotal + savings },
                    { label: 'Discount', amount: -savings, tone: 'success' as const },
                  ]
                : [{ label: plural(count, 'item'), amount: subtotal }]),
              delivery > 0
                ? { label: 'Delivery', amount: delivery }
                : { label: 'Delivery', text: 'Free', tone: 'success' as const },
            ]}
            totalLabel={delivery > 0 ? 'Total' : 'Subtotal'}
            total={subtotal + delivery}
          />
        </AppCard>
        <Suggestions title="You might also like" excludeIds={items.map((i) => i.productId)} />
      </>
    );
  }

  return (
    <AppScreen
      scroll
      onRefresh={load}
      header={
        <ScreenHeader
          title="Your bag"
          subtitle={count > 0 ? plural(count, 'item') : undefined}
          right={
            items.length > 0 ? (
              <IconButton
                icon={Trash2}
                size={20}
                color={colors.text}
                label="Empty bag"
                onPress={() => setConfirmClear(true)}
              />
            ) : undefined
          }
        />
      }
      footer={
        items.length > 0 ? (
          <StickyFooter insetBottom={false}>
            <View style={{ flex: 1 }}>
              <AppText variant="h2">{formatMoney(subtotal + delivery, store)}</AppText>
              <AppText
                variant="caption"
                tone={savings > 0 ? 'success' : 'muted'}
                numberOfLines={1}
              >
                {savings > 0
                  ? `You save ${formatMoney(savings, store)}`
                  : delivery > 0
                    ? 'Including delivery'
                    : 'Free delivery'}
              </AppText>
            </View>
            <AppButton
              label="Checkout"
              size="lg"
              disabled={blocked}
              onPress={() => push({ name: 'checkout' })}
              style={{ flex: 1.2 }}
            />
          </StickyFooter>
        ) : null
      }
      contentContainerStyle={{ gap: spacing.md }}
    >
      {body}
      <ConfirmSheet
        visible={confirmClear}
        title="Empty your bag?"
        message="Every item will be removed. This can't be undone."
        confirmLabel="Empty bag"
        onClose={() => setConfirmClear(false)}
        onConfirm={() => {
          clear().catch((err) => toast.error(errorMessage(err)));
        }}
      />
    </AppScreen>
  );
}
