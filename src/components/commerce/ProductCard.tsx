import React, { memo } from 'react';
import { ScrollView, useWindowDimensions, View } from 'react-native';
import { useNavStore } from '../../navigation/useNavStore';
import { useTheme } from '../../theme/ThemeProvider';
import { Product } from '../../types/platform';
import { galleryImages, summarize } from '../../utils/product';
import { AppText, FadeIn, PressableScale, Skeleton, staggerDelay } from '../ui';
import { formatMoney } from '../../utils/format';
import { AddButton } from './AddButton';
import { ProductImage } from './ProductImage';
import { WishlistButton } from './WishlistButton';

export const ProductCard = memo(function ProductCardView({
  product,
  width,
}: {
  product: Product;
  width: number;
}) {
  const { colors, mode, radius, spacing, store } = useTheme();
  const push = useNavStore(s => s.push);
  const info = summarize(product);
  const photo = galleryImages(product)[0];
  const soldOut = info.stock === 0;
  const inset = 6;
  const photoWidth = width - inset * 2;
  const photoHeight = Math.round(photoWidth * 0.95);

  return (
    <View style={{ width, flexGrow: 1 }}>
      <PressableScale
        onPress={() => push({ name: 'product', product })}
        scaleTo={0.98}
        accessibilityLabel={`${product.title}${soldOut ? ', sold out' : ''}`}
        style={{
          // Cards in a row share the tallest one's height.
          flexGrow: 1,
          backgroundColor: colors.surface,
          borderRadius: radius.lg,
          borderWidth: 1,
          borderColor: mode === 'dark' ? colors.border : 'rgba(0,0,0,0.06)',
          padding: inset,
        }}
      >
        <ProductImage
          uri={photo}
          title={product.title}
          style={{
            width: photoWidth,
            height: photoHeight,
            borderRadius: radius.md,
            opacity: soldOut ? 0.5 : 1,
          }}
        />
        {info.discount > 0 ? (
          <View
            style={{
              position: 'absolute',
              left: inset,
              top: inset,
              backgroundColor: colors.primary,
              borderTopLeftRadius: radius.md,
              borderBottomRightRadius: radius.md,
              paddingHorizontal: 7,
              paddingVertical: 3,
            }}
          >
            <AppText
              weight="700"
              style={{
                color: colors.primaryForeground,
                fontSize: 10,
                lineHeight: 12,
              }}
            >
              {info.discount}%{'\n'}OFF
            </AppText>
          </View>
        ) : null}

        <View
          style={{
            paddingHorizontal: 4,
            paddingTop: spacing.sm,
            gap: 2,
            flexGrow: 1,
          }}
        >
          {soldOut || info.stock <= 5 ? (
            <AppText
              weight="600"
              tone={soldOut ? 'muted' : 'warning'}
              style={{ fontSize: 10.5, lineHeight: 14 }}
            >
              {soldOut ? 'Sold out' : `Only ${info.stock} left`}
            </AppText>
          ) : null}
          <AppText
            variant="bodySm"
            weight="600"
            numberOfLines={2}
            style={{ minHeight: 38 }}
          >
            {product.title}
          </AppText>
        </View>

        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: spacing.xs,
            paddingHorizontal: 4,
            paddingTop: spacing.sm,
            paddingBottom: 2,
          }}
        >
          <View style={{ flexShrink: 1 }}>
            <AppText
              weight="700"
              numberOfLines={1}
              style={{ fontSize: 13.5, lineHeight: 18 }}
            >
              {info.hasPriceRange ? 'From ' : ''}
              {formatMoney(info.price, store)}
            </AppText>
            {info.compareAtPrice ? (
              <AppText
                tone="muted"
                numberOfLines={1}
                style={{
                  fontSize: 11,
                  lineHeight: 14,
                  textDecorationLine: 'line-through',
                }}
              >
                {formatMoney(info.compareAtPrice, store)}
              </AppText>
            ) : null}
          </View>
          <AddButton product={product} />
        </View>
      </PressableScale>
      <WishlistButton
        product={product}
        size={30}
        style={{
          position: 'absolute',
          top: inset + 6,
          right: inset + 6,
          backgroundColor: colors.surface,
        }}
      />
    </View>
  );
});

/** Card width for the app's product grid: two columns on phones, more on tablets. */
export function useProductGrid() {
  const { spacing } = useTheme();
  const { width } = useWindowDimensions();
  const columns = Math.max(2, Math.floor(width / 230));
  const gap = spacing.md;
  return {
    columns,
    gap,
    cardWidth: Math.floor(
      (width - spacing.lg * 2 - gap * (columns - 1)) / columns,
    ),
  };
}

export function ProductGrid({
  products,
  filler,
}: {
  products: Product[];
  /** Takes the empty place when the last row is short. */
  filler?: React.ReactNode;
}) {
  const { columns, gap, cardWidth } = useProductGrid();
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap }}>
      {products.map((product, i) => (
        <FadeIn
          key={product._id}
          delay={staggerDelay(i)}
          style={{ width: cardWidth }}
        >
          <ProductCard product={product} width={cardWidth} />
        </FadeIn>
      ))}
      {filler && products.length % columns !== 0 ? (
        <View style={{ width: cardWidth }}>{filler}</View>
      ) : null}
    </View>
  );
}

export function ProductGridSkeleton({ count = 6 }: { count?: number }) {
  const { colors, radius, spacing } = useTheme();
  const { gap, cardWidth } = useProductGrid();
  return (
    <View
      accessibilityLabel="Loading"
      style={{ flexDirection: 'row', flexWrap: 'wrap', gap }}
    >
      {Array.from({ length: count }, (_, i) => (
        <View
          key={i}
          style={{
            width: cardWidth,
            backgroundColor: colors.surface,
            borderRadius: radius.lg,
            padding: 6,
          }}
        >
          <Skeleton
            height={Math.round((cardWidth - 12) * 0.95)}
            style={{ borderRadius: radius.md }}
          />
          <View style={{ padding: spacing.md, gap: spacing.sm }}>
            <Skeleton width="85%" />
            <Skeleton width="50%" height={16} />
          </View>
        </View>
      ))}
    </View>
  );
}

/** Horizontal shelf that bleeds to the screen edges. */
export function ProductRail({ products }: { products: Product[] }) {
  const { spacing } = useTheme();
  const { width } = useWindowDimensions();
  const cardWidth = Math.min(160, Math.round(width * 0.38));
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={{
        paddingHorizontal: spacing.lg,
        paddingVertical: spacing.xs,
        gap: spacing.md,
      }}
    >
      {products.map((product, i) => (
        <FadeIn
          key={product._id}
          delay={staggerDelay(i)}
          offset={0}
          style={{ width: cardWidth }}
        >
          <ProductCard product={product} width={cardWidth} />
        </FadeIn>
      ))}
    </ScrollView>
  );
}
