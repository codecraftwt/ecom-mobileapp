import React, { memo } from 'react';
import { ScrollView, useWindowDimensions, View } from 'react-native';
import { useNavStore } from '../../navigation/useNavStore';
import { useTheme } from '../../theme/ThemeProvider';
import { Product } from '../../types/platform';
import { galleryImages, summarize } from '../../utils/product';
import { AppText, PressableScale, Skeleton } from '../ui';
import { PriceRow } from './PriceRow';
import { ProductImage } from './ProductImage';
import { WishlistButton } from './WishlistButton';

export const ProductCard = memo(function ProductCardView({
  product,
  width,
}: {
  product: Product;
  width: number;
}) {
  const { colors, mode, radius, spacing } = useTheme();
  const push = useNavStore((s) => s.push);
  const info = summarize(product);
  const photo = galleryImages(product)[0];
  const soldOut = info.stock === 0;
  const category = product.categories?.[0]?.name;

  return (
    <View style={{ width }}>
      <PressableScale
        onPress={() => push({ name: 'product', product })}
        accessibilityLabel={`${product.title}${soldOut ? ', sold out' : ''}`}
        style={{
          // Cards in a row share the tallest one's height when a price wraps.
          flexGrow: 1,
          backgroundColor: colors.surface,
          borderRadius: radius.lg,
          overflow: 'hidden',
        }}
      >
        <ProductImage
          uri={photo}
          title={product.title}
          style={[
            { width, height: Math.round(width * 1.18), opacity: soldOut ? 0.55 : 1 },
            // Photos sit on the card itself, except in dark mode where black products would vanish.
            photo && mode === 'light' ? { backgroundColor: colors.surface } : null,
          ]}
        />
        {soldOut || info.stock <= 5 ? (
          <View
            style={{
              position: 'absolute',
              left: spacing.sm,
              top: Math.round(width * 1.18) - 30,
              backgroundColor: colors.surface,
              borderRadius: radius.sm,
              paddingHorizontal: spacing.sm,
              paddingVertical: 3,
            }}
          >
            <AppText variant="caption" weight="600" tone={soldOut ? 'muted' : 'warning'}>
              {soldOut ? 'Sold out' : `Only ${info.stock} left`}
            </AppText>
          </View>
        ) : null}

        <View style={{ padding: spacing.md, gap: 3 }}>
          {category ? (
            <AppText variant="caption" tone="muted" numberOfLines={1}>
              {category}
            </AppText>
          ) : null}
          <AppText variant="bodySm" numberOfLines={1}>
            {product.title}
          </AppText>
          <PriceRow
            price={info.price}
            compareAtPrice={info.compareAtPrice}
            discount={info.discount}
            prefix={info.hasPriceRange ? 'From ' : undefined}
          />
        </View>
      </PressableScale>
      <WishlistButton
        product={product}
        style={{
          position: 'absolute',
          top: spacing.sm,
          right: spacing.sm,
          backgroundColor: colors.background,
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
    cardWidth: Math.floor((width - spacing.lg * 2 - gap * (columns - 1)) / columns),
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
      {products.map((product) => (
        <ProductCard key={product._id} product={product} width={cardWidth} />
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
    <View accessibilityLabel="Loading" style={{ flexDirection: 'row', flexWrap: 'wrap', gap }}>
      {Array.from({ length: count }, (_, i) => (
        <View
          key={i}
          style={{
            width: cardWidth,
            backgroundColor: colors.surface,
            borderRadius: radius.lg,
            overflow: 'hidden',
          }}
        >
          <Skeleton height={Math.round(cardWidth * 1.18)} style={{ borderRadius: 0 }} />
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
  const cardWidth = Math.min(176, Math.round(width * 0.4));
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={{ paddingHorizontal: spacing.lg, gap: spacing.md }}
    >
      {products.map((product) => (
        <ProductCard key={product._id} product={product} width={cardWidth} />
      ))}
    </ScrollView>
  );
}
