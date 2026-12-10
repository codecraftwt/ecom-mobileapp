import {
  ArrowLeft,
  Barcode,
  CheckCircle2,
  Layers,
  Minus,
  Package,
  Plus,
  ShoppingCart,
  Tag,
} from 'lucide-react-native';
import React, { useState } from 'react';
import {
  Alert,
  Dimensions,
  Image,
  ScrollView,
  TouchableOpacity,
  View,
} from 'react-native';
import { AppBadge, AppButton, AppCard, AppText } from '../../components/ui';
import { ApiClientError, apiFetch, resolveMediaUrl } from '../../services/api';
import { useTheme } from '../../theme/ThemeProvider';
import { Product } from '../../types/platform';

const SCREEN_WIDTH = Dimensions.get('window').width;

interface ProductDetailScreenProps {
  product: Product;
  onBack: () => void;
  onAddedToCart?: () => void;
}

export function ProductDetailScreen({
  product,
  onBack,
  onAddedToCart,
}: ProductDetailScreenProps) {
  const { colors, store, spacing, radius } = useTheme();
  const currency = store?.currencySymbol || '$';

  const [selectedSku, setSelectedSku] = useState(product.variants[0]?.sku || '');
  const [qty, setQty] = useState(1);
  const [activeImageIdx, setActiveImageIdx] = useState(0);
  const [adding, setAdding] = useState(false);

  const activeVariant =
    product.variants.find((v) => v.sku === selectedSku) || product.variants[0];
  const images = product.images.length > 0 ? product.images : [];
  const inStock = (activeVariant?.stockQty ?? 0) > 0;
  const isLowStock =
    inStock && (activeVariant?.stockQty ?? 0) <= (activeVariant?.lowStockThreshold ?? 5);

  const hasDiscount =
    activeVariant?.compareAtPrice !== undefined &&
    activeVariant.compareAtPrice > activeVariant.price;
  const discountPct = hasDiscount
    ? Math.round(
        ((activeVariant.compareAtPrice! - activeVariant.price) /
          activeVariant.compareAtPrice!) *
          100,
      )
    : 0;

  async function handleAddToCart() {
    if (!activeVariant) return;
    setAdding(true);
    try {
      await apiFetch('/storefront/cart', {
        method: 'PUT',
        body: JSON.stringify({
          productId: product._id,
          sku: activeVariant.sku,
          quantity: qty,
        }),
      });
      Alert.alert(
        'Added to Cart',
        `${product.title} (${activeVariant.sku}) × ${qty} added to your cart.`,
      );
      onAddedToCart?.();
    } catch (err) {
      Alert.alert('Error', err instanceof ApiClientError ? err.message : 'Unable to add item');
    } finally {
      setAdding(false);
    }
  }

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      {/* Standard Page Header */}
      <View
        style={{
          height: 56,
          backgroundColor: colors.surface,
          borderBottomWidth: 1,
          borderBottomColor: colors.border,
          paddingHorizontal: spacing.lg,
          flexDirection: 'row',
          alignItems: 'center',
          gap: spacing.md,
        }}
      >
        <TouchableOpacity
          onPress={onBack}
          style={{
            width: 36,
            height: 36,
            borderRadius: radius.sm,
            borderWidth: 1,
            borderColor: colors.border,
            backgroundColor: colors.background,
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <ArrowLeft size={18} color={colors.text} />
        </TouchableOpacity>
        <AppText variant="h3" numberOfLines={1} style={{ flex: 1 }}>
          {product.title}
        </AppText>
      </View>

      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{ paddingBottom: spacing.xxl }}
      >
        {/* Image Gallery */}
        {images.length > 0 ? (
          <View style={{ backgroundColor: colors.surface }}>
            <ScrollView
              horizontal
              pagingEnabled
              showsHorizontalScrollIndicator={false}
              onMomentumScrollEnd={(e) => {
                const idx = Math.round(e.nativeEvent.contentOffset.x / SCREEN_WIDTH);
                setActiveImageIdx(idx);
              }}
            >
              {images.map((img, i) => (
                <Image
                  key={img + i}
                  source={{ uri: resolveMediaUrl(img) }}
                  style={{ width: SCREEN_WIDTH, height: 280 }}
                  resizeMode="cover"
                />
              ))}
            </ScrollView>

            {images.length > 1 ? (
              <View
                style={{
                  flexDirection: 'row',
                  justifyContent: 'center',
                  gap: spacing.xs,
                  paddingVertical: spacing.sm,
                }}
              >
                {images.map((_, i) => (
                  <View
                    key={i}
                    style={{
                      width: i === activeImageIdx ? 18 : 7,
                      height: 7,
                      borderRadius: radius.full,
                      backgroundColor:
                        i === activeImageIdx ? colors.primary : colors.border,
                    }}
                  />
                ))}
              </View>
            ) : null}
          </View>
        ) : (
          <View
            style={{
              width: SCREEN_WIDTH,
              height: 220,
              backgroundColor: colors.surface,
              borderBottomWidth: 1,
              borderBottomColor: colors.border,
              alignItems: 'center',
              justifyContent: 'center',
              gap: spacing.sm,
            }}
          >
            <Package size={48} color={colors.textMuted} />
            <AppText variant="caption" tone="muted">
              No product image
            </AppText>
          </View>
        )}

        {/* Main Info */}
        <View style={{ padding: spacing.lg, gap: spacing.lg }}>
          <View style={{ gap: spacing.xs }}>
            {product.categories && product.categories.length > 0 ? (
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs }}>
                {product.categories.map((cat) => (
                  <AppBadge key={cat._id} label={cat.name} tone="primary" />
                ))}
              </View>
            ) : null}

            <AppText variant="h1" style={{ marginTop: spacing.xs }}>
              {product.title}
            </AppText>

            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                flexWrap: 'wrap',
                gap: spacing.sm,
                marginTop: spacing.xs,
              }}
            >
              <AppText variant="display" tone="primary">
                {currency}
                {(activeVariant?.price ?? 0).toFixed(2)}
              </AppText>

              {hasDiscount ? (
                <>
                  <AppText
                    variant="body"
                    tone="muted"
                    style={{ textDecorationLine: 'line-through' }}
                  >
                    {currency}
                    {activeVariant.compareAtPrice!.toFixed(2)}
                  </AppText>
                  <AppBadge label={`${discountPct}% OFF`} tone="success" />
                </>
              ) : null}
            </View>

            <View style={{ marginTop: spacing.xs }}>
              <AppBadge
                label={
                  !inStock
                    ? 'Out of Stock'
                    : isLowStock
                      ? `Low Stock (${activeVariant?.stockQty} left)`
                      : `In Stock (${activeVariant?.stockQty} available)`
                }
                tone={!inStock ? 'error' : isLowStock ? 'warning' : 'success'}
              />
            </View>
          </View>

          {/* Variant / Option Selector */}
          <AppCard style={{ gap: spacing.sm }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.xs }}>
              <Layers size={16} color={colors.primary} />
              <AppText variant="h3">Select Option</AppText>
            </View>

            {product.variants.map((v) => {
              const active = v.sku === activeVariant?.sku;
              return (
                <TouchableOpacity
                  key={v.sku}
                  onPress={() => {
                    setSelectedSku(v.sku);
                    setQty(1);
                  }}
                  style={{
                    flexDirection: 'row',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    borderWidth: 1.5,
                    borderColor: active ? colors.primary : colors.border,
                    backgroundColor: colors.background,
                    borderRadius: radius.md,
                    padding: spacing.md,
                  }}
                >
                  <View style={{ flex: 1 }}>
                    <AppText variant="bodySm" weight="600">
                      {v.title}
                    </AppText>
                    <AppText variant="caption" tone="muted">
                      SKU: {v.sku} · {v.stockQty > 0 ? `${v.stockQty} in stock` : 'Out of stock'}
                    </AppText>
                  </View>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.xs }}>
                    <AppText variant="h3" tone="primary">
                      {currency}
                      {v.price.toFixed(2)}
                    </AppText>
                    {active ? <CheckCircle2 size={16} color={colors.primary} /> : null}
                  </View>
                </TouchableOpacity>
              );
            })}
          </AppCard>

          {/* Description */}
          <AppCard style={{ gap: spacing.xs }}>
            <AppText variant="h3">Description</AppText>
            <AppText variant="bodySm" tone="muted">
              {product.description?.trim()
                ? product.description
                : 'No detailed description provided for this product.'}
            </AppText>
          </AppCard>

          {/* Specifications & Tags */}
          <AppCard style={{ gap: spacing.sm }}>
            <AppText variant="h3">Product Specifications</AppText>

            <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
              <AppText variant="bodySm" tone="muted">
                SKU
              </AppText>
              <AppText variant="bodySm" weight="600">
                {activeVariant?.sku || '—'}
              </AppText>
            </View>

            {activeVariant?.barcode ? (
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.xs }}>
                  <Barcode size={14} color={colors.textMuted} />
                  <AppText variant="bodySm" tone="muted">
                    Barcode
                  </AppText>
                </View>
                <AppText variant="bodySm" weight="600">
                  {activeVariant.barcode}
                </AppText>
              </View>
            ) : null}

            {product.tags && product.tags.length > 0 ? (
              <View style={{ gap: spacing.xs, marginTop: spacing.xs }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.xs }}>
                  <Tag size={14} color={colors.textMuted} />
                  <AppText variant="bodySm" tone="muted">
                    Tags
                  </AppText>
                </View>
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs }}>
                  {product.tags.map((t) => (
                    <AppBadge key={t} label={t} tone="neutral" />
                  ))}
                </View>
              </View>
            ) : null}
          </AppCard>
        </View>
      </ScrollView>

      {/* Sticky Bottom Add to Cart Bar */}
      <View
        style={{
          backgroundColor: colors.surface,
          borderTopWidth: 1,
          borderTopColor: colors.border,
          paddingHorizontal: spacing.lg,
          paddingVertical: spacing.md,
          flexDirection: 'row',
          alignItems: 'center',
          gap: spacing.md,
        }}
      >
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm }}>
          <AppButton
            label=""
            icon={Minus}
            size="sm"
            variant="outline"
            disabled={!inStock || qty <= 1}
            onPress={() => setQty((q) => Math.max(1, q - 1))}
          />
          <AppText variant="h3" style={{ minWidth: 22, textAlign: 'center' }}>
            {qty}
          </AppText>
          <AppButton
            label=""
            icon={Plus}
            size="sm"
            variant="outline"
            disabled={!inStock || qty >= (activeVariant?.stockQty ?? 1)}
            onPress={() =>
              setQty((q) => Math.min(activeVariant?.stockQty ?? 1, q + 1))
            }
          />
        </View>

        <AppButton
          label={
            inStock
              ? `Add · ${currency}${((activeVariant?.price ?? 0) * qty).toFixed(2)}`
              : 'Out of Stock'
          }
          icon={ShoppingCart}
          loading={adding}
          disabled={!inStock}
          onPress={() => void handleAddToCart()}
          style={{ flex: 1 }}
        />
      </View>
    </View>
  );
}
