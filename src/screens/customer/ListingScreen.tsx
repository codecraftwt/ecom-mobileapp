import {
  ArrowUpDown,
  BadgePercent,
  ChevronDown,
  ChevronRight,
  Heart,
  LayoutGrid,
  PackageCheck,
  type LucideIcon,
  Search,
  SearchX,
  SlidersHorizontal,
} from 'lucide-react-native';
import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { FlatList, Pressable, ScrollView, Switch, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  ProductCard,
  ProductGridSkeleton,
  ProductImage,
  PromoCard,
  SearchBarButton,
  useProductGrid,
} from '../../components/commerce';
import {
  AppButton,
  AppScreen,
  AppText,
  Chip,
  EmptyState,
  ErrorState,
  FadeIn,
  GradientView,
  IconButton,
  ScreenHeader,
  Sheet,
  staggerDelay,
  useRefresh,
} from '../../components/ui';
import { useNavStore } from '../../navigation/useNavStore';
import { fetchProducts, useCatalogStore } from '../../stores/useCatalogStore';
import { useTheme } from '../../theme/ThemeProvider';
import { Product } from '../../types/platform';
import { formatMoney, plural } from '../../utils/format';
import {
  applyFilters,
  countFilters,
  galleryImages,
  NO_FILTERS,
  PriceBucket,
  priceBuckets,
  ProductFilters,
  SortKey,
  summarize,
} from '../../utils/product';

const SORTS: Array<{ key: SortKey; label: string }> = [
  { key: 'newest', label: 'Newest first' },
  { key: 'priceAsc', label: 'Price: low to high' },
  { key: 'priceDesc', label: 'Price: high to low' },
  { key: 'discount', label: 'Biggest discount' },
];

const DISCOUNTS = [10, 25, 40];

/** Compact pill in the scrolling toolbar; ink when it is changing what the list shows. */
function ToolbarButton({
  label,
  icon: Icon,
  active,
  chevron = false,
  onPress,
}: {
  label: string;
  icon?: LucideIcon;
  active: boolean;
  chevron?: boolean;
  onPress: () => void;
}) {
  const { colors, tints, radius, spacing } = useTheme();
  const fg = active ? tints.onSecondary : colors.text;
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ selected: active }}
      style={({ pressed }) => ({
        height: 36,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        paddingHorizontal: spacing.md,
        borderRadius: radius.full,
        borderWidth: 1,
        borderColor: active ? colors.secondary : colors.border,
        backgroundColor: active ? colors.secondary : colors.surface,
        opacity: pressed ? 0.7 : 1,
      })}
    >
      {Icon ? <Icon size={15} color={fg} strokeWidth={2} /> : null}
      <AppText
        variant="bodySm"
        weight="600"
        numberOfLines={1}
        style={{ color: fg }}
      >
        {label}
      </AppText>
      {chevron ? <ChevronDown size={14} color={fg} strokeWidth={2.2} /> : null}
    </Pressable>
  );
}

/** Category pill with a small photo, so the row reads at a glance. */
function CategoryPill({
  name,
  photo,
  selected,
  onPress,
}: {
  name: string;
  photo?: string;
  selected: boolean;
  onPress: () => void;
}) {
  const { colors, tints, radius } = useTheme();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ selected }}
      accessibilityLabel={name}
      style={({ pressed }) => ({
        height: 40,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
        paddingLeft: 4,
        paddingRight: 14,
        borderRadius: radius.full,
        backgroundColor: selected ? colors.secondary : colors.surface,
        borderWidth: 1,
        borderColor: selected ? colors.secondary : 'rgba(0,0,0,0.06)',
        opacity: pressed ? 0.75 : 1,
      })}
    >
      {photo !== undefined ? (
        <ProductImage
          uri={photo || undefined}
          title={name}
          iconSize={14}
          style={{ width: 32, height: 32, borderRadius: 16 }}
        />
      ) : (
        <View
          style={{
            width: 32,
            height: 32,
            borderRadius: 16,
            backgroundColor: colors.accent,
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <LayoutGrid size={15} color="#1A1A1A" strokeWidth={2} />
        </View>
      )}
      <AppText
        variant="bodySm"
        weight="600"
        numberOfLines={1}
        style={{ color: selected ? tints.onSecondary : colors.text }}
      >
        {name}
      </AppText>
    </Pressable>
  );
}

interface ListingScreenProps {
  title: string;
  categoryId?: string;
  q?: string;
  minDiscount?: number;
  /** Absent on the Shop tab, which has nothing to go back to. */
  onBack?: () => void;
}

export function ListingScreen({
  title,
  categoryId = '',
  q,
  minDiscount = 0,
  onBack,
}: ListingScreenProps) {
  const { colors, tints, store, spacing, radius } = useTheme();
  const insets = useSafeAreaInsets();
  const push = useNavStore(s => s.push);
  const openTab = useNavStore(s => s.openTab);
  const categories = useCatalogStore(s => s.categories);
  const allProducts = useCatalogStore(s => s.products);
  const { columns, gap, cardWidth } = useProductGrid();

  const [category, setCategory] = useState(categoryId);
  const [products, setProducts] = useState<Product[]>([]);
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>(
    'loading',
  );
  const [sort, setSort] = useState<SortKey>('newest');
  const [filters, setFilters] = useState<ProductFilters>({
    ...NO_FILTERS,
    minDiscount,
  });
  const [draft, setDraft] = useState<ProductFilters>(filters);
  const [sheet, setSheet] = useState<'sort' | 'filter' | null>(null);
  const request = useRef(0);

  const load = useCallback(async () => {
    request.current += 1;
    const id = request.current;
    try {
      const items = await fetchProducts({ q, categoryId: category });
      // A slower answer for a category the shopper already left is dropped.
      if (id !== request.current) return;
      setProducts(items);
      setStatus('ready');
    } catch {
      if (id === request.current) setStatus('error');
    }
  }, [q, category]);

  useEffect(() => {
    setStatus('loading');
    void load();
  }, [load]);

  const refreshControl = useRefresh(load);
  const buckets = useMemo(() => priceBuckets(products), [products]);
  const visible = useMemo(
    () => applyFilters(products, filters, sort),
    [products, filters, sort],
  );
  const draftCount = useMemo(
    () => applyFilters(products, draft, 'newest').length,
    [products, draft],
  );
  const activeFilters = countFilters(filters);

  const bucketLabel = ({ min, max }: PriceBucket) => {
    if (min === undefined) return `Under ${formatMoney(max ?? 0, store)}`;
    if (max === undefined) return `${formatMoney(min, store)} and up`;
    return `${formatMoney(min, store)} to ${formatMoney(max, store)}`;
  };

  function retry() {
    setStatus('loading');
    void load();
  }

  const onOffer = filters.minDiscount > 0;
  const toolbar = (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={{ gap: spacing.sm, paddingHorizontal: spacing.lg }}
    >
      <ToolbarButton
        label={
          sort === 'newest' ? 'Sort' : SORTS.find(s => s.key === sort)!.label
        }
        icon={ArrowUpDown}
        chevron
        active={sort !== 'newest'}
        onPress={() => setSheet('sort')}
      />
      <ToolbarButton
        label={activeFilters > 0 ? `Filter · ${activeFilters}` : 'Filter'}
        icon={SlidersHorizontal}
        active={activeFilters > 0}
        onPress={() => {
          setDraft(filters);
          setSheet('filter');
        }}
      />
      <ToolbarButton
        label="On offer"
        icon={BadgePercent}
        active={onOffer}
        onPress={() =>
          setFilters(f => ({ ...f, minDiscount: onOffer ? 0 : 1 }))
        }
      />
      <ToolbarButton
        label="In stock"
        icon={PackageCheck}
        active={filters.inStockOnly}
        onPress={() => setFilters(f => ({ ...f, inStockOnly: !f.inStockOnly }))}
      />
    </ScrollView>
  );

  const header = (
    <>
      {onBack ? (
        <>
          <ScreenHeader
            title={title}
            subtitle={
              status === 'ready' ? plural(visible.length, 'item') : undefined
            }
            onBack={onBack}
            right={
              <IconButton
                icon={Search}
                label="Search products"
                onPress={() => push({ name: 'search', initialQuery: q })}
              />
            }
          />
          <View style={{ paddingVertical: spacing.md }}>{toolbar}</View>
        </>
      ) : (
        <GradientView
          vertical
          from={tints.headerTop}
          to={tints.headerBottom}
          style={{
            paddingTop: insets.top + spacing.md,
            paddingBottom: spacing.md,
            gap: spacing.md,
          }}
        >
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'flex-end',
              justifyContent: 'space-between',
              paddingHorizontal: spacing.lg,
            }}
          >
            <View>
              <AppText variant="h1" accessibilityRole="header">
                {title}
              </AppText>
              <AppText variant="caption" weight="600" style={{ opacity: 0.7 }}>
                {status === 'ready'
                  ? `${plural(visible.length, 'product')} to explore`
                  : 'Loading…'}
              </AppText>
            </View>
          </View>
          <View style={{ paddingHorizontal: spacing.lg }}>
            <SearchBarButton />
          </View>
          {categories.length > 0 ? (
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={{
                gap: spacing.sm,
                paddingHorizontal: spacing.lg,
              }}
            >
              <CategoryPill
                name="All"
                selected={category === ''}
                onPress={() => {
                  setFilters(f => ({
                    ...f,
                    minPrice: undefined,
                    maxPrice: undefined,
                  }));
                  setCategory('');
                }}
              />
              {categories.map(c => {
                const sample = allProducts.find(p =>
                  p.categories?.some(x => x._id === c._id),
                );
                return (
                  <CategoryPill
                    key={c._id}
                    name={c.name}
                    photo={
                      c.imageUrl ||
                      (sample ? galleryImages(sample)[0] : '') ||
                      ''
                    }
                    selected={category === c._id}
                    onPress={() => {
                      // Price bands are cut per category, so one picked elsewhere no longer fits.
                      setFilters(f => ({
                        ...f,
                        minPrice: undefined,
                        maxPrice: undefined,
                      }));
                      setCategory(c._id);
                    }}
                  />
                );
              })}
            </ScrollView>
          ) : null}
          {toolbar}
        </GradientView>
      )}
    </>
  );

  // A pale-yellow strip that points at the deals in what is showing.
  const deals = products.filter(p => summarize(p).discount > 0);
  const best = deals.reduce((m, p) => Math.max(m, summarize(p).discount), 0);
  const dealsStrip =
    deals.length > 0 && !onOffer ? (
      <Pressable
        onPress={() => setFilters(f => ({ ...f, minDiscount: 1 }))}
        accessibilityRole="button"
        accessibilityLabel={`${plural(
          deals.length,
          'item',
        )} on offer, up to ${best}% off. Show them`}
        style={({ pressed }) => ({
          flexDirection: 'row',
          alignItems: 'center',
          gap: spacing.md,
          padding: spacing.md,
          borderRadius: radius.lg,
          backgroundColor: tints.cream,
          borderWidth: 1,
          borderColor: colors.accent,
          opacity: pressed ? 0.8 : 1,
        })}
      >
        <View
          style={{
            width: 40,
            height: 40,
            borderRadius: radius.md,
            backgroundColor: colors.accent,
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <BadgePercent size={20} color="#1A1A1A" strokeWidth={2} />
        </View>
        <View style={{ flex: 1 }}>
          <AppText weight="700">Up to {best}% off</AppText>
          <AppText variant="caption" tone="muted">
            {plural(deals.length, 'item')} on offer right now
          </AppText>
        </View>
        <AppText variant="bodySm" weight="700" tone="primary">
          View
        </AppText>
        <ChevronRight size={16} color={colors.primary} strokeWidth={2.4} />
      </Pressable>
    ) : null;

  let body: React.ReactNode;
  if (status === 'error') {
    body = <ErrorState onRetry={retry} />;
  } else if (status === 'loading') {
    body = (
      <View style={{ padding: spacing.lg }}>
        <ProductGridSkeleton />
      </View>
    );
  } else {
    body = (
      <FlatList
        // FlatList cannot change its column count in place, e.g. when a tablet rotates.
        key={columns}
        data={visible}
        numColumns={columns}
        keyExtractor={item => item._id}
        renderItem={({ item, index }) => (
          // The first screenful cascades in; later rows just fade as they scroll up.
          <FadeIn
            delay={index < 8 ? staggerDelay(index) : 0}
            style={{ width: cardWidth }}
          >
            <ProductCard product={item} width={cardWidth} />
          </FadeIn>
        )}
        columnWrapperStyle={{ gap }}
        contentContainerStyle={{
          padding: spacing.lg,
          paddingBottom: spacing.lg + 72,
          gap,
        }}
        showsVerticalScrollIndicator={false}
        refreshControl={refreshControl}
        ListHeaderComponent={
          dealsStrip || activeFilters > 0 ? (
            <View style={{ gap: spacing.md }}>
              {dealsStrip}
              {activeFilters > 0 ? (
                <View
                  style={{
                    flexDirection: 'row',
                    flexWrap: 'wrap',
                    gap: spacing.sm,
                  }}
                >
                  {filters.minPrice !== undefined ||
                  filters.maxPrice !== undefined ? (
                    <Chip
                      selected
                      label={bucketLabel({
                        min: filters.minPrice,
                        max: filters.maxPrice,
                      })}
                      onRemove={() =>
                        setFilters(f => ({
                          ...f,
                          minPrice: undefined,
                          maxPrice: undefined,
                        }))
                      }
                    />
                  ) : null}
                  {filters.minDiscount > 0 ? (
                    <Chip
                      selected
                      label={
                        filters.minDiscount === 1
                          ? 'On offer'
                          : `${filters.minDiscount}%+ off`
                      }
                      onRemove={() =>
                        setFilters(f => ({ ...f, minDiscount: 0 }))
                      }
                    />
                  ) : null}
                  {filters.inStockOnly ? (
                    <Chip
                      selected
                      label="In stock"
                      onRemove={() =>
                        setFilters(f => ({ ...f, inStockOnly: false }))
                      }
                    />
                  ) : null}
                </View>
              ) : null}
            </View>
          ) : undefined
        }
        ListFooterComponent={
          !onBack && visible.length > 0 ? (
            <PromoCard
              icon={Heart}
              title="Not ready to decide?"
              message="Tap a heart to save it to your wishlist."
              onPress={() => openTab('wishlist')}
            />
          ) : undefined
        }
        ListEmptyComponent={
          <EmptyState
            icon={SearchX}
            title={q ? `Nothing found for "${q}"` : 'No products here yet'}
            message={
              activeFilters > 0
                ? 'Try removing a filter to see more.'
                : 'Try a different word or browse another category.'
            }
            actionLabel={
              activeFilters > 0 ? 'Clear filters' : 'Browse all products'
            }
            onAction={() => {
              if (activeFilters > 0) {
                setFilters(NO_FILTERS);
              } else {
                setCategory('');
                openTab('shop');
              }
            }}
          />
        }
      />
    );
  }

  return (
    <AppScreen padded={false} header={header}>
      {body}

      <Sheet
        visible={sheet === 'sort'}
        title="Sort by"
        onClose={() => setSheet(null)}
      >
        {SORTS.map(({ key, label }) => {
          const selected = sort === key;
          return (
            <Pressable
              key={key}
              onPress={() => {
                setSort(key);
                setSheet(null);
              }}
              accessibilityRole="radio"
              accessibilityState={{ checked: selected }}
              style={{
                minHeight: 52,
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'space-between',
              }}
            >
              <AppText weight={selected ? '600' : '400'}>{label}</AppText>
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
      </Sheet>

      <Sheet
        visible={sheet === 'filter'}
        title="Filter"
        onClose={() => setSheet(null)}
        footer={
          <>
            <AppButton
              label="Clear all"
              variant="outline"
              onPress={() => setDraft(NO_FILTERS)}
              style={{ flex: 1 }}
            />
            <AppButton
              label={`Show ${plural(draftCount, 'item')}`}
              onPress={() => {
                setFilters(draft);
                setSheet(null);
              }}
              style={{ flex: 1.4 }}
            />
          </>
        }
      >
        <View style={{ gap: spacing.xl, paddingTop: spacing.sm }}>
          {buckets.length > 0 ? (
            <View style={{ gap: spacing.md }}>
              <AppText variant="h3">Price</AppText>
              <View
                style={{
                  flexDirection: 'row',
                  flexWrap: 'wrap',
                  gap: spacing.sm,
                }}
              >
                {buckets.map(bucket => {
                  const selected =
                    draft.minPrice === bucket.min &&
                    draft.maxPrice === bucket.max;
                  return (
                    <Chip
                      key={bucketLabel(bucket)}
                      label={bucketLabel(bucket)}
                      selected={selected}
                      onPress={() =>
                        setDraft(d => ({
                          ...d,
                          minPrice: selected ? undefined : bucket.min,
                          maxPrice: selected ? undefined : bucket.max,
                        }))
                      }
                    />
                  );
                })}
              </View>
            </View>
          ) : null}

          <View style={{ gap: spacing.md }}>
            <AppText variant="h3">Discount</AppText>
            <View
              style={{
                flexDirection: 'row',
                flexWrap: 'wrap',
                gap: spacing.sm,
              }}
            >
              {DISCOUNTS.map(pct => (
                <Chip
                  key={pct}
                  label={`${pct}% or more`}
                  selected={draft.minDiscount === pct}
                  onPress={() =>
                    setDraft(d => ({
                      ...d,
                      minDiscount: d.minDiscount === pct ? 0 : pct,
                    }))
                  }
                />
              ))}
            </View>
          </View>

          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'space-between',
            }}
          >
            <AppText variant="h3">In stock only</AppText>
            <Switch
              value={draft.inStockOnly}
              onValueChange={inStockOnly =>
                setDraft(d => ({ ...d, inStockOnly }))
              }
              trackColor={{ true: colors.primary, false: colors.border }}
              thumbColor="#FFFFFF"
              accessibilityLabel="In stock only"
            />
          </View>
        </View>
      </Sheet>
    </AppScreen>
  );
}
