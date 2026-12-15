import {
  ArrowLeft,
  Banknote,
  BadgePercent,
  CreditCard,
  type LucideIcon,
  Share2,
  ShoppingBag,
  TicketPercent,
  Truck,
  X,
} from 'lucide-react-native';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Animated,
  FlatList,
  Modal,
  Pressable,
  ScrollView,
  Share,
  useWindowDimensions,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';
import {
  PriceRow,
  ProductImage,
  ProductRail,
  ProductReviews,
  WishlistButton,
} from '../../components/commerce';
import {
  AppBadge,
  AppButton,
  AppText,
  Chip,
  Fill,
  IconButton,
  QuantityStepper,
  SectionHeader,
  StickyFooter,
} from '../../components/ui';
import { useNavStore } from '../../navigation/useNavStore';
import { ApiClientError } from '../../services/api';
import { selectCartCount, useCartStore } from '../../stores/useCartStore';
import { fetchProduct, useCatalogStore } from '../../stores/useCatalogStore';
import { useShopperStore } from '../../stores/useShopperStore';
import { toast } from '../../stores/useToastStore';
import { useTheme } from '../../theme/ThemeProvider';
import { Product } from '../../types/platform';
import { errorMessage } from '../../utils/errors';
import { formatMoney } from '../../utils/format';
import { activeVariants, discountPercent, galleryImages, summarize } from '../../utils/product';

const HEADER_HEIGHT = 56;

function InfoLine({ icon: Icon, text }: { icon: LucideIcon; text: string }) {
  const { colors, radius, spacing } = useTheme();
  return (
    <View style={{ flexDirection: 'row', gap: spacing.md, alignItems: 'center' }}>
      <View
        style={{
          width: 34,
          height: 34,
          borderRadius: radius.sm,
          backgroundColor: colors.accent,
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <Icon size={17} color="#1A1A1A" strokeWidth={1.9} />
      </View>
      <AppText variant="bodySm" style={{ flex: 1 }}>
        {text}
      </AppText>
    </View>
  );
}

/** Section title with a short brand-yellow bar in front of it. */
function SectionTitle({ children }: { children: string }) {
  const { colors, spacing } = useTheme();
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm }}>
      <View style={{ width: 4, height: 18, borderRadius: 2, backgroundColor: colors.accent }} />
      <AppText variant="h3" accessibilityRole="header">
        {children}
      </AppText>
    </View>
  );
}

function Section({ children }: { children: React.ReactNode }) {
  const { colors, spacing } = useTheme();
  return (
    <View style={{ backgroundColor: colors.surface, padding: spacing.lg, gap: spacing.md }}>
      {children}
    </View>
  );
}

function ImageViewer({
  images,
  title,
  startIndex,
  onClose,
}: {
  images: string[];
  title: string;
  startIndex: number;
  onClose: () => void;
}) {
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  return (
    <Modal
      visible
      transparent
      animationType="fade"
      statusBarTranslucent
      navigationBarTranslucent
      onRequestClose={onClose}
    >
      <View style={{ flex: 1, backgroundColor: '#FFFFFF' }}>
        <FlatList
          data={images}
          horizontal
          pagingEnabled
          initialScrollIndex={startIndex}
          getItemLayout={(_, index) => ({ length: width, offset: width * index, index })}
          showsHorizontalScrollIndicator={false}
          keyExtractor={(item) => item}
          renderItem={({ item }) => (
            <ScrollView
              style={{ width }}
              maximumZoomScale={3}
              minimumZoomScale={1}
              contentContainerStyle={{ height }}
            >
              <ProductImage
                uri={item}
                title={title}
                resizeMode="contain"
                style={{ width, height, backgroundColor: '#FFFFFF' }}
              />
            </ScrollView>
          )}
        />
        <IconButton
          icon={X}
          label="Close photos"
          color="#1A1A1A"
          onPress={onClose}
          style={{ position: 'absolute', top: insets.top + 6, right: 10 }}
        />
      </View>
    </Modal>
  );
}

export function ProductDetailScreen({ product: initial }: { product: Product }) {
  const { colors, tints, mode, store, spacing, radius } = useTheme();
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const push = useNavStore((s) => s.push);
  const pop = useNavStore((s) => s.pop);
  const openTab = useNavStore((s) => s.openTab);
  const catalog = useCatalogStore((s) => s.products);
  const cartItems = useCartStore((s) => s.items);
  const cartCount = useCartStore(selectCartCount);
  const setQuantity = useCartStore((s) => s.setQuantity);
  const addViewed = useShopperStore((s) => s.addViewed);

  const [product, setProduct] = useState(initial);
  const [unavailable, setUnavailable] = useState(false);
  const variants = activeVariants(product);
  const [selectedSku, setSelectedSku] = useState(
    () => (variants.find((v) => v.stockQty > 0) ?? variants[0])?.sku ?? '',
  );
  const [chosenQty, setChosenQty] = useState<number | null>(null);
  const [imageIndex, setImageIndex] = useState(0);
  const [viewerOpen, setViewerOpen] = useState(false);
  const [busy, setBusy] = useState<'add' | 'buy' | null>(null);
  const gallery = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const scrollY = useRef(new Animated.Value(0)).current;

  // Cards can come from a saved wishlist or an older listing, so check price and stock again.
  useEffect(() => {
    let active = true;
    fetchProduct(initial._id)
      .then((fresh) => {
        if (!active) return;
        setProduct(fresh);
        addViewed(fresh);
      })
      .catch((err) => {
        if (active && err instanceof ApiClientError && err.status === 404) setUnavailable(true);
      });
    return () => {
      active = false;
    };
  }, [initial._id, addViewed]);

  const images = galleryImages(product);
  const variant = variants.find((v) => v.sku === selectedSku) ?? variants[0];
  const stock = unavailable ? 0 : variant?.stockQty ?? 0;
  const inStock = stock > 0;
  const lowStock = inStock && stock <= (variant?.lowStockThreshold ?? 5);
  const discount = discountPercent(variant);
  const priceVaries = variants.some((v) => v.price !== variant?.price);

  const cartLine = cartItems.find((i) => i.productId === product._id && i.sku === variant?.sku);
  const qty = Math.min(chosenQty ?? cartLine?.quantity ?? 1, Math.max(1, stock));
  const bagMatches = cartLine?.quantity === qty;

  const similar = useMemo(() => {
    const ids = new Set(product.categories?.map((c) => c._id));
    const others = catalog.filter((p) => p._id !== product._id && summarize(p).stock > 0);
    const related = others.filter((p) => p.categories?.some((c) => ids.has(c._id)));
    return (related.length >= 2 ? related : others).slice(0, 8);
  }, [catalog, product]);

  const galleryHeight = Math.min(Math.round(width * 1.08), Math.round(height * 0.52));
  const headerOpacity = scrollY.interpolate({
    inputRange: [galleryHeight - 160, galleryHeight - 70],
    outputRange: [0, 1],
    extrapolate: 'clamp',
  });

  function selectVariant(sku: string) {
    setSelectedSku(sku);
    setChosenQty(null);
    const photo = variants.find((v) => v.sku === sku)?.imageUrl;
    const target = photo ? images.indexOf(photo) : -1;
    if (target >= 0) gallery.current?.scrollTo({ x: target * width, animated: true });
  }

  async function addToBag() {
    if (!variant) return;
    if (bagMatches) {
      openTab('bag');
      return;
    }
    setBusy('add');
    try {
      await setQuantity(product._id, variant.sku, qty);
      setChosenQty(null);
      toast.success(cartLine ? 'Bag updated' : 'Added to your bag', {
        label: 'View bag',
        onPress: () => openTab('bag'),
      });
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setBusy(null);
    }
  }

  async function buyNow() {
    if (!variant) return;
    setBusy('buy');
    try {
      if (!bagMatches) await setQuantity(product._id, variant.sku, qty);
      setChosenQty(null);
      push({ name: 'checkout' });
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setBusy(null);
    }
  }

  const shipping = store?.shippingConfig;
  let deliveryText = 'Free delivery';
  if (shipping?.flatFee) {
    deliveryText = `Delivery ${formatMoney(shipping.flatFee, store)}`;
    if (shipping.freeAbove > 0) {
      deliveryText += `, free from ${formatMoney(shipping.freeAbove, store)}`;
    }
  }
  const details: Array<[string, string]> = [
    ...(product.categories?.length
      ? [['Category', product.categories.map((c) => c.name).join(', ')] as [string, string]]
      : []),
    ...(variant && variant.title !== 'Default'
      ? [['Option', variant.title] as [string, string]]
      : []),
    ['SKU', variant?.sku ?? 'Not set'],
    ...(variant?.barcode ? [['Barcode', variant.barcode] as [string, string]] : []),
  ];

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <Animated.ScrollView
        showsVerticalScrollIndicator={false}
        scrollEventThrottle={16}
        onScroll={Animated.event([{ nativeEvent: { contentOffset: { y: scrollY } } }], {
          useNativeDriver: true,
        })}
        contentContainerStyle={{ gap: spacing.sm, paddingBottom: spacing.xl }}
      >
        <View>
          <View style={{ backgroundColor: colors.surface }}>
            <ScrollView
              ref={gallery}
              horizontal
              pagingEnabled
              showsHorizontalScrollIndicator={false}
              onMomentumScrollEnd={(e) =>
                setImageIndex(Math.round(e.nativeEvent.contentOffset.x / width))
              }
            >
              {(images.length > 0 ? images : [undefined]).map((uri, i) => (
                <Pressable
                  key={uri ?? 'placeholder'}
                  disabled={!uri}
                  onPress={() => setViewerOpen(true)}
                  accessibilityRole="imagebutton"
                  accessibilityLabel={`${product.title}, photo ${i + 1} of ${images.length || 1}`}
                  // The photo starts below the top buttons, so the yellow fade never covers it.
                  style={{
                    width,
                    paddingTop: insets.top + HEADER_HEIGHT,
                    backgroundColor: uri ? tints.sunken : undefined,
                  }}
                >
                  <ProductImage
                    uri={uri}
                    title={product.title}
                    resizeMode="contain"
                    iconSize={104}
                    style={{ width, height: galleryHeight - HEADER_HEIGHT + spacing.lg }}
                  />
                </Pressable>
              ))}
            </ScrollView>

            {/* Soft brand-yellow fade behind the top buttons, melting into the photo. */}
            <Svg
              pointerEvents="none"
              width={width}
              height={insets.top + HEADER_HEIGHT}
              style={{ position: 'absolute', top: 0, left: 0 }}
            >
              <Defs>
                <LinearGradient id="pdpTopFade" x1="0" y1="0" x2="0" y2="1">
                  <Stop offset="0" stopColor={colors.accent} stopOpacity={mode === 'dark' ? 0.22 : 0.55} />
                  <Stop offset="1" stopColor={colors.accent} stopOpacity={0} />
                </LinearGradient>
              </Defs>
              <Rect width={width} height={insets.top + HEADER_HEIGHT} fill="url(#pdpTopFade)" />
            </Svg>

            {images.length > 1 ? (
              <View
                style={{
                  position: 'absolute',
                  bottom: spacing.md,
                  alignSelf: 'center',
                  flexDirection: 'row',
                  gap: 6,
                }}
              >
                {images.map((uri, i) => (
                  <View
                    key={uri}
                    style={{
                      width: i === imageIndex ? 20 : 6,
                      height: 6,
                      borderRadius: radius.full,
                      backgroundColor: i === imageIndex ? colors.text : colors.textMuted,
                      opacity: i === imageIndex ? 1 : 0.4,
                    }}
                  />
                ))}
              </View>
            ) : null}
          </View>
        </View>

        <Section>
          <View style={{ gap: spacing.xs }}>
            {product.categories?.[0] ? (
              <AppText variant="bodySm" tone="muted">
                {product.categories[0].name}
              </AppText>
            ) : null}
            <AppText variant="h1" accessibilityRole="header">
              {product.title}
            </AppText>
          </View>
          <View style={{ gap: spacing.xs }}>
            <PriceRow
              large
              price={variant?.price ?? 0}
              compareAtPrice={variant?.compareAtPrice}
              discount={discount}
            />
            {store?.taxConfig?.enabled ? (
              <AppText variant="caption" tone="muted">
                {store.taxConfig.pricesIncludeTax
                  ? 'Tax included'
                  : `Plus ${store.taxConfig.ratePercent}% tax at checkout`}
              </AppText>
            ) : null}
          </View>
          {unavailable ? (
            <AppBadge label="No longer available" tone="error" />
          ) : !inStock ? (
            <AppBadge label="Sold out" tone="error" />
          ) : lowStock ? (
            <AppBadge label={`Only ${stock} left`} tone="warning" />
          ) : (
            <AppBadge label="In stock" tone="success" />
          )}
        </Section>

        <Section>
          {variants.length > 1 ? (
            <>
              <SectionTitle>Choose an option</SectionTitle>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm }}>
                {variants.map((v) => (
                  <Chip
                    key={v.sku}
                    label={
                      priceVaries ? `${v.title} · ${formatMoney(v.price, store)}` : v.title
                    }
                    selected={v.sku === variant?.sku}
                    disabled={v.stockQty === 0}
                    onPress={() => selectVariant(v.sku)}
                  />
                ))}
              </View>
            </>
          ) : null}
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'space-between',
            }}
          >
            <View>
              <SectionTitle>Quantity</SectionTitle>
              {cartLine ? (
                <AppText variant="caption" tone="muted">
                  {cartLine.quantity} in your bag
                </AppText>
              ) : null}
            </View>
            <QuantityStepper value={qty} max={stock} onChange={setChosenQty} />
          </View>
        </Section>

        <Section>
          <SectionTitle>Offers and delivery</SectionTitle>
          {discount > 0 && variant?.compareAtPrice ? (
            <InfoLine
              icon={BadgePercent}
              text={`You save ${formatMoney(variant.compareAtPrice - variant.price, store)} on this item`}
            />
          ) : null}
          {store?.featureFlags.coupons ? (
            <InfoLine icon={TicketPercent} text="Have a promo code? Add it at checkout" />
          ) : null}
          <InfoLine icon={Truck} text={deliveryText} />
          {store?.featureFlags.codEnabled ? (
            <InfoLine icon={Banknote} text="Cash on delivery available" />
          ) : null}
          {store?.featureFlags.razorpayEnabled ? (
            <InfoLine icon={CreditCard} text="Online payment (Razorpay) available" />
          ) : null}
        </Section>

        <Section>
          <SectionTitle>Product details</SectionTitle>
          {product.description?.trim() ? (
            <AppText tone="muted">{product.description.trim()}</AppText>
          ) : null}
          <View>
            {details.map(([label, value], i) => (
              <View
                key={label}
                style={{
                  flexDirection: 'row',
                  gap: spacing.lg,
                  paddingVertical: spacing.sm + 2,
                  borderTopWidth: i === 0 ? 0 : 1,
                  borderTopColor: colors.border,
                }}
              >
                <AppText variant="bodySm" tone="muted" style={{ width: 92 }}>
                  {label}
                </AppText>
                <AppText variant="bodySm" style={{ flex: 1 }}>
                  {value}
                </AppText>
              </View>
            ))}
          </View>
          {product.tags?.length ? (
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm }}>
              {product.tags.map((tag) => (
                <Chip
                  key={tag}
                  label={tag}
                  onPress={() => push({ name: 'listing', title: tag, q: tag })}
                />
              ))}
            </View>
          ) : null}
        </Section>

        {store?.featureFlags.reviews ? (
          <Section>
            <ProductReviews productId={product._id} />
          </Section>
        ) : null}

        {similar.length > 0 ? (
          <View style={{ paddingTop: spacing.lg, gap: spacing.md }}>
            <View style={{ paddingHorizontal: spacing.lg }}>
              <SectionHeader title="You may also like" />
            </View>
            <ProductRail products={similar} />
          </View>
        ) : null}
      </Animated.ScrollView>

      {/* The bar fades in once the photo has scrolled away; the buttons are always there. */}
      <View
        pointerEvents="box-none"
        style={{ position: 'absolute', top: 0, left: 0, right: 0, paddingTop: insets.top }}
      >
        <Animated.View
          pointerEvents="none"
          style={{
            position: 'absolute',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            opacity: headerOpacity,
          }}
        >
          <Fill
            style={{
              backgroundColor: colors.surface,
              borderBottomWidth: 1,
              borderBottomColor: colors.border,
            }}
          />
          {/* The same soft yellow fade as the top of the photo, so the bar matches it. */}
          <Svg width={width} height={insets.top + HEADER_HEIGHT}>
            <Defs>
              <LinearGradient id="pdpBarFade" x1="0" y1="0" x2="0" y2="1">
                <Stop offset="0" stopColor={colors.accent} stopOpacity={mode === 'dark' ? 0.22 : 0.55} />
                <Stop offset="1" stopColor={colors.accent} stopOpacity={mode === 'dark' ? 0.06 : 0.14} />
              </LinearGradient>
            </Defs>
            <Rect width={width} height={insets.top + HEADER_HEIGHT} fill="url(#pdpBarFade)" />
          </Svg>
        </Animated.View>
        <View
          pointerEvents="box-none"
          style={{
            height: HEADER_HEIGHT,
            flexDirection: 'row',
            alignItems: 'center',
            paddingHorizontal: spacing.sm,
            gap: spacing.sm,
          }}
        >
          <IconButton filled icon={ArrowLeft} label="Go back" onPress={pop} />
          <Animated.View pointerEvents="none" style={{ flex: 1, opacity: headerOpacity }}>
            <AppText variant="h3" numberOfLines={1}>
              {product.title}
            </AppText>
          </Animated.View>
          <IconButton
            filled
            icon={Share2}
            size={19}
            label="Share this product"
            onPress={() => {
              const price = formatMoney(variant?.price ?? 0, store);
              Share.share({
                message: `${product.title}, ${price}${store?.name ? ` at ${store.name}` : ''}`,
              }).catch(() => {});
            }}
          />
          <WishlistButton product={product} size={44} />
          <IconButton
            filled
            icon={ShoppingBag}
            size={20}
            label="Bag"
            badge={cartCount}
            onPress={() => openTab('bag')}
          />
        </View>
      </View>

      <StickyFooter>
        {inStock ? (
          <>
            <AppButton
              label={bagMatches ? 'Go to bag' : cartLine ? 'Update bag' : 'Add to bag'}
              icon={ShoppingBag}
              variant="soft"
              size="lg"
              loading={busy === 'add'}
              disabled={busy === 'buy'}
              onPress={() => void addToBag()}
              style={{ flex: 1 }}
            />
            <AppButton
              label="Buy now"
              size="lg"
              loading={busy === 'buy'}
              disabled={busy === 'add'}
              onPress={() => void buyNow()}
              style={{ flex: 1 }}
            />
          </>
        ) : (
          <View
            style={{
              flex: 1,
              height: 52,
              borderRadius: radius.md,
              backgroundColor: tints.sunken,
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <AppText variant="button" tone="muted">
              {unavailable ? 'No longer available' : 'Sold out'}
            </AppText>
          </View>
        )}
      </StickyFooter>

      {viewerOpen ? (
        <ImageViewer
          key={mode}
          images={images}
          title={product.title}
          startIndex={imageIndex}
          onClose={() => setViewerOpen(false)}
        />
      ) : null}
    </View>
  );
}
