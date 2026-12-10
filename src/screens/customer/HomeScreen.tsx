import { Bell, Search, ShoppingBag } from 'lucide-react-native';
import React, { useMemo } from 'react';
import { Pressable, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  type Banner,
  BannerCarousel,
  CategoryStrip,
  ProductGrid,
  ProductGridSkeleton,
  ProductRail,
} from '../../components/commerce';
import {
  AppButton,
  AppScreen,
  AppText,
  BrandMark,
  EmptyState,
  ErrorState,
  IconButton,
  SectionHeader,
  Skeleton,
} from '../../components/ui';
import { useUnreadUpdates } from '../../hooks/useUnreadUpdates';
import { useNavStore } from '../../navigation/useNavStore';
import { useAuthStore } from '../../stores/useAuthStore';
import { useCatalogStore } from '../../stores/useCatalogStore';
import { useOrdersStore } from '../../stores/useOrdersStore';
import { useShopper } from '../../stores/useShopperStore';
import { useTheme } from '../../theme/ThemeProvider';
import { mix } from '../../utils/color';
import { galleryImages, summarize } from '../../utils/product';

const GRID_LIMIT = 10;
/** Below this, shelves would only repeat what the main grid already shows. */
const SHELF_MIN_CATALOG = 8;

function HomeHeader() {
  const { colors, tints, store, spacing, radius } = useTheme();
  const insets = useSafeAreaInsets();
  const push = useNavStore((s) => s.push);
  const firstName = useAuthStore((s) => s.user?.name.trim().split(' ')[0]);
  const unread = useUnreadUpdates();

  return (
    <View
      style={{
        backgroundColor: colors.surface,
        paddingTop: insets.top + spacing.xs,
        paddingBottom: spacing.md,
        paddingHorizontal: spacing.lg,
        borderBottomWidth: 1,
        borderBottomColor: colors.border,
      }}
    >
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md }}>
        <BrandMark size={38} />
        <View style={{ flex: 1 }}>
          <AppText variant="h3" numberOfLines={1}>
            {store?.name || 'Store'}
          </AppText>
          {firstName ? (
            <AppText variant="caption" tone="muted" numberOfLines={1}>
              Hi {firstName}, good to see you
            </AppText>
          ) : null}
        </View>
        <IconButton
          icon={Bell}
          label="Notifications"
          badge={unread}
          onPress={() => push({ name: 'notifications' })}
          style={{ marginRight: -spacing.sm }}
        />
      </View>

      <Pressable
        onPress={() => push({ name: 'search' })}
        accessibilityRole="search"
        accessibilityLabel="Search products"
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          gap: spacing.sm + 2,
          height: 46,
          marginTop: spacing.sm,
          paddingHorizontal: spacing.md + 2,
          borderRadius: radius.md,
          backgroundColor: tints.sunken,
        }}
      >
        <Search size={18} color={colors.textMuted} strokeWidth={1.8} />
        <AppText tone="muted">Search for products</AppText>
      </Pressable>
    </View>
  );
}

function HomeSkeleton() {
  const { spacing, radius } = useTheme();
  return (
    <View style={{ paddingHorizontal: spacing.lg, gap: spacing.xl }}>
      <View style={{ flexDirection: 'row', gap: spacing.md, overflow: 'hidden' }}>
        {Array.from({ length: 5 }, (_, i) => (
          <Skeleton key={i} width={72} height={72} round />
        ))}
      </View>
      <Skeleton height={196} style={{ borderRadius: radius.lg }} />
      <ProductGridSkeleton count={4} />
    </View>
  );
}

export function HomeScreen() {
  const { store, tints, spacing } = useTheme();
  const push = useNavStore((s) => s.push);
  const openTab = useNavStore((s) => s.openTab);
  const { products, categories, status, load } = useCatalogStore();
  const loadOrders = useOrdersStore((s) => s.load);
  const recentlyViewed = useShopper((s) => s.recentlyViewed);

  const deals = useMemo(
    () =>
      products
        .map((product) => ({ product, info: summarize(product) }))
        .filter(({ info }) => info.discount > 0 && info.stock > 0)
        .sort((a, b) => b.info.discount - a.info.discount)
        .map(({ product }) => product),
    [products],
  );

  const filledCategories = useMemo(
    () =>
      categories
        .map((category) => ({
          category,
          items: products.filter((p) => p.categories?.some((c) => c._id === category._id)),
        }))
        .filter(({ items }) => items.length > 0),
    [categories, products],
  );
  const shelves = filledCategories.filter(({ items }) => items.length >= 3);

  // There is no banner feed in the API, so the hero slides are made from the live catalogue.
  const banners: Banner[] = [];
  if (products.length > 0) {
    const newest = products.find((p) => galleryImages(p).length > 0) ?? products[0];
    banners.push({
      id: 'new',
      title: 'Fresh finds, just landed',
      subtitle: store?.tagline || 'The latest from our shelves',
      cta: 'Shop new in',
      imageUrl: galleryImages(newest)[0],
      imageTitle: newest.title,
      from: tints.heroFrom,
      to: tints.heroTo,
      onPress: () => push({ name: 'listing', title: 'New in' }),
    });
  }
  if (deals.length > 0) {
    const warm = mix(tints.heroTo, '#8A3D00', 0.6);
    banners.push({
      id: 'deals',
      title: `Up to ${summarize(deals[0]).discount}% off`,
      subtitle: 'Marked down right now',
      cta: 'See offers',
      imageUrl: galleryImages(deals[0])[0],
      imageTitle: deals[0].title,
      from: mix(warm, '#14081C', 0.5),
      to: warm,
      onPress: () => push({ name: 'listing', title: 'Offers', minDiscount: 1 }),
    });
  }
  shelves.slice(0, 2).forEach(({ category, items }, i) => {
    const cool = mix(tints.heroTo, i === 0 ? '#123B5C' : '#0F4A3C', 0.85);
    banners.push({
      id: category._id,
      title: `The ${category.name} edit`,
      subtitle: 'Picked from the collection',
      cta: 'Explore',
      imageUrl: category.imageUrl || galleryImages(items[0])[0],
      imageTitle: items[0].title,
      from: mix(cool, '#0B0A14', 0.5),
      to: cool,
      onPress: () => push({ name: 'listing', title: category.name, categoryId: category._id }),
    });
  });

  const showShelves = products.length >= SHELF_MIN_CATALOG;
  const viewed = recentlyViewed.filter((v) => products.some((p) => p._id === v._id));

  let body: React.ReactNode;
  if (status === 'error') {
    body = <ErrorState onRetry={() => void load()} />;
  } else if (status !== 'ready') {
    body = <HomeSkeleton />;
  } else if (products.length === 0) {
    body = (
      <EmptyState
        icon={ShoppingBag}
        title="The shelves are being stocked"
        message="There's nothing on sale just yet. Pull down to check again."
      />
    );
  } else {
    body = (
      <>
        {filledCategories.length > 0 ? (
          <CategoryStrip categories={filledCategories.map((c) => c.category)} products={products} />
        ) : null}

        <BannerCarousel banners={banners} />

        {showShelves && deals.length >= 2 ? (
          <View
            style={{
              backgroundColor: tints.accentSoft,
              paddingVertical: spacing.xl,
              gap: spacing.md,
            }}
          >
            <View style={{ paddingHorizontal: spacing.lg }}>
              <SectionHeader
                title="Biggest markdowns"
                actionLabel="See all"
                onAction={() => push({ name: 'listing', title: 'Offers', minDiscount: 1 })}
              />
            </View>
            <ProductRail products={deals.slice(0, 8)} />
          </View>
        ) : null}

        {showShelves
          ? shelves.slice(0, 3).map(({ category, items }) => (
              <View key={category._id} style={{ gap: spacing.md }}>
                <View style={{ paddingHorizontal: spacing.lg }}>
                  <SectionHeader
                    title={category.name}
                    actionLabel="See all"
                    onAction={() =>
                      push({ name: 'listing', title: category.name, categoryId: category._id })
                    }
                  />
                </View>
                <ProductRail products={items.slice(0, 8)} />
              </View>
            ))
          : null}

        {showShelves && viewed.length >= 2 ? (
          <View style={{ gap: spacing.md }}>
            <View style={{ paddingHorizontal: spacing.lg }}>
              <SectionHeader title="Pick up where you left off" />
            </View>
            <ProductRail products={viewed} />
          </View>
        ) : null}

        <View style={{ paddingHorizontal: spacing.lg, gap: spacing.md }}>
          <SectionHeader title={showShelves ? 'New arrivals' : 'Shop everything'} />
          <ProductGrid products={products.slice(0, GRID_LIMIT)} />
          {products.length > GRID_LIMIT ? (
            <AppButton
              label="Browse all products"
              variant="outline"
              onPress={() => openTab('shop')}
              fullWidth
              style={{ marginTop: spacing.xs }}
            />
          ) : null}
        </View>
      </>
    );
  }

  return (
    <AppScreen
      scroll
      padded={false}
      header={<HomeHeader />}
      onRefresh={async () => {
        await Promise.all([load(), loadOrders()]);
      }}
      contentContainerStyle={{ paddingVertical: spacing.lg, gap: spacing.xl }}
    >
      {body}
    </AppScreen>
  );
}
