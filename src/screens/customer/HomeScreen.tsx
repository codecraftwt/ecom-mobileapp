import {
  ArrowRight,
  BadgePercent,
  Bell,
  Heart,
  type LucideIcon,
  Package,
  ShoppingBag,
  Sparkles,
} from 'lucide-react-native';
import React, { useMemo } from 'react';
import { View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  type Banner,
  BannerCarousel,
  CategoryGrid,
  ProductGrid,
  ProductGridSkeleton,
  ProductRail,
  SearchBarButton,
} from '../../components/commerce';
import {
  AppButton,
  AppScreen,
  AppText,
  EmptyState,
  ErrorState,
  GradientView,
  IconButton,
  PressableScale,
  SectionHeader,
  Skeleton,
} from '../../components/ui';
import { useUnreadUpdates } from '../../hooks/useUnreadUpdates';
import { useNavStore } from '../../navigation/useNavStore';
import { useAuthStore } from '../../stores/useAuthStore';
import { fetchProduct, useCatalogStore } from '../../stores/useCatalogStore';
import { useOrdersStore } from '../../stores/useOrdersStore';
import { useMessagesStore } from '../../stores/useMessagesStore';
import { useShopper } from '../../stores/useShopperStore';
import { toast } from '../../stores/useToastStore';
import { VIVID } from '../../theme/palette';
import { useTheme } from '../../theme/ThemeProvider';
import { StoreBanner } from '../../types/platform';
import { errorMessage } from '../../utils/errors';
import { formatMoney } from '../../utils/format';
import { galleryImages, summarize } from '../../utils/product';

const GRID_LIMIT = 10;
/** Below this, shelves would only repeat what the main grid already shows. */
const SHELF_MIN_CATALOG = 8;
const MAX_BANNERS = 4;

/** The header owns the brand colour, so banners contrast with it. */
const BANNER_COLORS = [VIVID.violet, VIVID.teal, VIVID.orange, VIVID.blue];

async function openBanner(banner: StoreBanner) {
  const { push } = useNavStore.getState();
  const { linkType, linkValue = '', linkTitle } = banner;
  if (linkType === 'category') {
    push({ name: 'listing', title: linkTitle, categoryId: linkValue });
  } else if (linkType === 'search') {
    push({ name: 'listing', title: linkValue, q: linkValue });
  } else if (linkType === 'offers') {
    push({ name: 'listing', title: 'Offers', minDiscount: 1 });
  } else if (linkType === 'product') {
    const known = useCatalogStore.getState().products.find((p) => p._id === linkValue);
    try {
      push({ name: 'product', product: known ?? (await fetchProduct(linkValue)) });
    } catch (err) {
      toast.error(errorMessage(err));
    }
  }
}

function greeting(hour: number): string {
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  return 'Good evening';
}

function HomeHeader() {
  const { colors, tints, store, spacing, radius } = useTheme();
  const insets = useSafeAreaInsets();
  const push = useNavStore((s) => s.push);
  const openTab = useNavStore((s) => s.openTab);
  const user = useAuthStore((s) => s.user);
  const firstName = user?.name.trim().split(' ')[0];
  const initials = (user?.name ?? '?')
    .split(' ')
    .map((w) => w[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();
  const unread = useUnreadUpdates();
  // Ink on yellow in light mode; light text on the dimmed yellow in dark mode.
  const ink = colors.text;

  return (
    <GradientView
      vertical
      from={tints.headerTop}
      to={tints.headerBottom}
      style={{
        paddingTop: insets.top + spacing.md,
        paddingBottom: spacing.lg,
        paddingHorizontal: spacing.lg,
        gap: spacing.md,
      }}
    >
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md }}>
        <View style={{ flex: 1 }}>
          <AppText
            weight="700"
            numberOfLines={1}
            style={{ color: ink, fontSize: 11, lineHeight: 15, letterSpacing: 0.8 }}
          >
            {greeting(new Date().getHours()).toUpperCase()}
            {firstName ? `, ${firstName.toUpperCase()}` : ''}
          </AppText>
          <AppText variant="h1" numberOfLines={1} style={{ color: ink }}>
            {store?.name || 'Shop'}
          </AppText>
        </View>
        <IconButton
          icon={Bell}
          label="Notifications"
          badge={unread}
          size={20}
          color={ink}
          onPress={() => push({ name: 'notifications' })}
          style={{ width: 40, height: 40, backgroundColor: colors.surface }}
        />
        <PressableScale
          onPress={() => openTab('account')}
          scaleTo={0.92}
          accessibilityLabel="Your account"
          style={{
            width: 40,
            height: 40,
            borderRadius: radius.full,
            backgroundColor: '#1A1A1A',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <AppText weight="700" style={{ color: '#FFFFFF', fontSize: 13 }}>
            {initials}
          </AppText>
        </PressableScale>
      </View>

      <SearchBarButton />
    </GradientView>
  );
}

function Shortcut({
  icon: Icon,
  label,
  onPress,
}: {
  icon: LucideIcon;
  label: string;
  onPress: () => void;
}) {
  const { colors, tints, radius, spacing } = useTheme();
  return (
    <PressableScale
      onPress={onPress}
      scaleTo={0.94}
      accessibilityLabel={label}
      style={{ flex: 1, alignItems: 'center', gap: 6 }}
    >
      <View
        style={{
          width: '100%',
          aspectRatio: 1.15,
          borderRadius: radius.lg,
          backgroundColor: tints.cream,
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <Icon size={24} color={colors.text} strokeWidth={1.9} />
      </View>
      <AppText weight="600" align="center" numberOfLines={1} style={{ fontSize: 11.5, lineHeight: 15, marginHorizontal: spacing.xs }}>
        {label}
      </AppText>
    </PressableScale>
  );
}

/** Fills the gap beside an odd last product. */
function BrowseTile({ onPress }: { onPress: () => void }) {
  const { tints, radius, spacing } = useTheme();
  return (
    <PressableScale
      onPress={onPress}
      accessibilityLabel="Browse the whole shop"
      style={{ flexGrow: 1 }}
    >
      <GradientView
        from={tints.heroTo}
        to={tints.heroFrom}
        style={{
          flexGrow: 1,
          minHeight: 180,
          borderRadius: radius.lg,
          padding: spacing.lg,
          justifyContent: 'space-between',
        }}
      >
        <ShoppingBag size={30} color="#FFFFFF" strokeWidth={1.6} />
        <View style={{ gap: spacing.md }}>
          <AppText variant="h2" style={{ color: '#FFFFFF' }}>
            Browse the whole shop
          </AppText>
          <View
            style={{
              width: 40,
              height: 40,
              borderRadius: radius.full,
              backgroundColor: '#FFFFFF',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <ArrowRight size={20} color={tints.heroTo} />
          </View>
        </View>
      </GradientView>
    </PressableScale>
  );
}

function HomeSkeleton() {
  const { spacing, radius } = useTheme();
  return (
    <View style={{ paddingHorizontal: spacing.lg, gap: spacing.xl }}>
      <Skeleton height={200} style={{ borderRadius: radius.lg + 4 }} />
      <View style={{ flexDirection: 'row', justifyContent: 'space-around' }}>
        {[0, 1, 2, 3].map((i) => (
          <Skeleton key={i} width={60} height={60} style={{ borderRadius: 20 }} />
        ))}
      </View>
      <ProductGridSkeleton count={4} />
    </View>
  );
}

export function HomeScreen() {
  const { colors, store, tints, spacing } = useTheme();
  const push = useNavStore((s) => s.push);
  const openTab = useNavStore((s) => s.openTab);
  const { products, categories, banners: storeBanners, status, load } = useCatalogStore();
  const loadOrders = useOrdersStore((s) => s.load);
  const loadMessages = useMessagesStore((s) => s.load);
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

  const banners = useMemo<Banner[]>(() => {
    if (storeBanners.length > 0) {
      return storeBanners.map((b) => ({
        id: b._id,
        title: b.title,
        subtitle: b.subtitle,
        cta: b.linkType === 'none' ? '' : b.ctaLabel,
        imageUrl: b.imageUrl,
        imageTitle: b.linkTitle,
        ...VIVID[b.color],
        onPress: () => void openBanner(b),
      }));
    }
    const slides: Array<Omit<Banner, 'from' | 'to'>> = [];
    if (deals.length >= 2) {
      slides.push({
        id: 'deals',
        title: `Up to ${summarize(deals[0]).discount}% off`,
        subtitle: `${deals.length} items marked down`,
        cta: 'See offers',
        imageUrl: galleryImages(deals[0])[0],
        imageTitle: deals[0].title,
        onPress: () => push({ name: 'listing', title: 'Offers', minDiscount: 1 }),
      });
    }
    // Products with a photo make the better banners, so they go first.
    const inStock = products.filter((p) => summarize(p).stock > 0);
    const photographed = inStock.filter((p) => galleryImages(p).length > 0);
    const rest = inStock.filter((p) => galleryImages(p).length === 0);
    [...photographed, ...rest].slice(0, MAX_BANNERS - slides.length).forEach((product) => {
      const info = summarize(product);
      const price = `${info.hasPriceRange ? 'From ' : ''}${formatMoney(info.price, store)}`;
      slides.push({
        id: product._id,
        title: product.title,
        subtitle: info.discount > 0 ? `${price}, ${info.discount}% off` : price,
        cta: 'Shop now',
        imageUrl: galleryImages(product)[0],
        imageTitle: product.title,
        onPress: () => push({ name: 'product', product }),
      });
    });
    return slides.map((slide, i) => ({ ...slide, ...BANNER_COLORS[i % BANNER_COLORS.length] }));
  }, [deals, products, push, store, storeBanners]);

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
        {banners.length > 0 ? <BannerCarousel banners={banners} /> : null}

        <View style={{ flexDirection: 'row', paddingHorizontal: spacing.lg, gap: spacing.sm + 2 }}>
          <Shortcut
            icon={Sparkles}
            label="New in"
            onPress={() => push({ name: 'listing', title: 'New in' })}
          />
          {deals.length > 0 ? (
            <Shortcut
              icon={BadgePercent}
              label="Offers"
              onPress={() => push({ name: 'listing', title: 'Offers', minDiscount: 1 })}
            />
          ) : (
            <Shortcut
              icon={ShoppingBag}
              label="Shop all"
              onPress={() => openTab('shop')}
            />
          )}
          <Shortcut
            icon={Package}
            label="Orders"
            onPress={() => push({ name: 'orders' })}
          />
          <Shortcut
            icon={Heart}
            label="Wishlist"
            onPress={() => openTab('wishlist')}
          />
        </View>

        {filledCategories.length > 0 ? (
          <View style={{ gap: spacing.md, paddingHorizontal: spacing.lg }}>
            <SectionHeader
              title="Shop by category"
              actionLabel={filledCategories.length > 8 ? 'See all' : undefined}
              onAction={() => openTab('shop')}
            />
            <CategoryGrid
              categories={filledCategories.slice(0, 8).map((c) => c.category)}
              products={products}
            />
          </View>
        ) : null}

        {showShelves && deals.length >= 2 ? (
          <View
            style={{
              backgroundColor: tints.cream,
              paddingVertical: spacing.lg,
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

        {/* Runs to the bottom of the page, so the white cards stand on colour. */}
        <View
          style={{
            flexGrow: 1,
            paddingHorizontal: spacing.lg,
            paddingBottom: spacing.xxl + 64, // room for the floating cart bar
            gap: spacing.lg,
            paddingTop: spacing.sm,
          }}
        >
          <SectionHeader
            title={showShelves ? 'New arrivals' : 'Picked for you'}
            actionLabel="See all"
            onAction={() => openTab('shop')}
          />
          <ProductGrid
            products={products.slice(0, GRID_LIMIT)}
            filler={<BrowseTile onPress={() => openTab('shop')} />}
          />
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
        await Promise.all([load(), loadOrders(), loadMessages()]);
      }}
      style={{ backgroundColor: colors.surface }}
      contentContainerStyle={{ paddingTop: spacing.md, gap: spacing.xl }}
    >
      {body}
    </AppScreen>
  );
}
