import {
  ArrowUpDown,
  Heart,
  type LucideIcon,
  Search,
  SearchX,
  SlidersHorizontal,
} from 'lucide-react-native';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { FlatList, Pressable, ScrollView, Switch, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  ProductCard,
  ProductGridSkeleton,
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
  GradientView,
  IconButton,
  ScreenHeader,
  Sheet,
  useRefresh,
} from '../../components/ui';
import { useNavStore } from '../../navigation/useNavStore';
import { fetchProducts, useCatalogStore } from '../../stores/useCatalogStore';
import { VIVID } from '../../theme/palette';
import { useTheme } from '../../theme/ThemeProvider';
import { Product } from '../../types/platform';
import { formatMoney, plural } from '../../utils/format';
import {
  applyFilters,
  countFilters,
  NO_FILTERS,
  PriceBucket,
  priceBuckets,
  ProductFilters,
  SortKey,
} from '../../utils/product';

const SORTS: Array<{ key: SortKey; label: string }> = [
  { key: 'newest', label: 'Newest first' },
  { key: 'priceAsc', label: 'Price: low to high' },
  { key: 'priceDesc', label: 'Price: high to low' },
  { key: 'discount', label: 'Biggest discount' },
];

const DISCOUNTS = [10, 25, 40];

function ToolbarButton({
  label,
  icon: Icon,
  active,
  onPress,
}: {
  label: string;
  icon: LucideIcon;
  /** Filled in while it is changing what the list shows. */
  active: boolean;
  onPress: () => void;
}) {
  const { colors, radius, spacing } = useTheme();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      style={({ pressed }) => ({
        flex: 1,
        height: 46,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: spacing.sm,
        paddingHorizontal: spacing.sm,
        borderRadius: radius.full,
        backgroundColor: active ? colors.primary : colors.surface,
        opacity: pressed ? 0.6 : 1,
      })}
    >
      <Icon size={17} color={active ? colors.primaryForeground : colors.primary} />
      <AppText
        variant="bodySm"
        weight="600"
        numberOfLines={1}
        style={{ flexShrink: 1, color: active ? colors.primaryForeground : colors.text }}
      >
        {label}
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
  const { colors, tints, store, spacing } = useTheme();
  const insets = useSafeAreaInsets();
  const push = useNavStore((s) => s.push);
  const openTab = useNavStore((s) => s.openTab);
  const categories = useCatalogStore((s) => s.categories);
  const { columns, gap, cardWidth } = useProductGrid();

  const [category, setCategory] = useState(categoryId);
  const [products, setProducts] = useState<Product[]>([]);
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading');
  const [sort, setSort] = useState<SortKey>('newest');
  const [filters, setFilters] = useState<ProductFilters>({ ...NO_FILTERS, minDiscount });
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
  const visible = useMemo(() => applyFilters(products, filters, sort), [products, filters, sort]);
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

  const header = (
    <>
      {onBack ? (
        <ScreenHeader
          title={title}
          subtitle={status === 'ready' ? plural(visible.length, 'item') : undefined}
          onBack={onBack}
          right={
            <IconButton
              icon={Search}
              label="Search products"
              color="#FFFFFF"
              onPress={() => push({ name: 'search', initialQuery: q })}
            />
          }
        />
      ) : (
        <GradientView
          from={tints.heroFrom}
          to={tints.heroTo}
          style={{
            paddingTop: insets.top + spacing.md,
            paddingBottom: spacing.lg,
            paddingHorizontal: spacing.lg,
            borderBottomLeftRadius: 24,
            borderBottomRightRadius: 24,
          }}
        >
          <SearchBarButton />
        </GradientView>
      )}
      <View style={{ paddingTop: spacing.md, gap: spacing.md }}>
        {!onBack && categories.length > 0 ? (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={{
              gap: spacing.sm,
              paddingHorizontal: spacing.lg,
            }}
          >
            {[{ _id: '', name: 'All' }, ...categories].map((c) => (
              <Chip
                key={c._id || 'all'}
                label={c.name}
                selected={category === c._id}
                onPress={() => {
                  // Price bands are cut per category, so one picked elsewhere no longer fits.
                  setFilters((f) => ({ ...f, minPrice: undefined, maxPrice: undefined }));
                  setCategory(c._id);
                }}
              />
            ))}
          </ScrollView>
        ) : null}
        <View style={{ flexDirection: 'row', gap: spacing.md, paddingHorizontal: spacing.lg }}>
          <ToolbarButton
            label={sort === 'newest' ? 'Sort' : SORTS.find((s) => s.key === sort)!.label}
            icon={ArrowUpDown}
            active={sort !== 'newest'}
            onPress={() => setSheet('sort')}
          />
          <ToolbarButton
            label={activeFilters > 0 ? `Filter (${activeFilters})` : 'Filter'}
            icon={SlidersHorizontal}
            active={activeFilters > 0}
            onPress={() => {
              setDraft(filters);
              setSheet('filter');
            }}
          />
        </View>
      </View>
    </>
  );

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
        keyExtractor={(item) => item._id}
        renderItem={({ item }) => <ProductCard product={item} width={cardWidth} />}
        columnWrapperStyle={{ gap }}
        contentContainerStyle={{ padding: spacing.lg, gap }}
        showsVerticalScrollIndicator={false}
        refreshControl={refreshControl}
        ListHeaderComponent={
          activeFilters > 0 ? (
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm }}>
              {filters.minPrice !== undefined || filters.maxPrice !== undefined ? (
                <Chip
                  selected
                  label={bucketLabel({ min: filters.minPrice, max: filters.maxPrice })}
                  onRemove={() =>
                    setFilters((f) => ({ ...f, minPrice: undefined, maxPrice: undefined }))
                  }
                />
              ) : null}
              {filters.minDiscount > 0 ? (
                <Chip
                  selected
                  label={filters.minDiscount === 1 ? 'On offer' : `${filters.minDiscount}%+ off`}
                  onRemove={() => setFilters((f) => ({ ...f, minDiscount: 0 }))}
                />
              ) : null}
              {filters.inStockOnly ? (
                <Chip
                  selected
                  label="In stock"
                  onRemove={() => setFilters((f) => ({ ...f, inStockOnly: false }))}
                />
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
              gradient={VIVID.violet}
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
            actionLabel={activeFilters > 0 ? 'Clear filters' : 'Browse all products'}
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

      <Sheet visible={sheet === 'sort'} title="Sort by" onClose={() => setSheet(null)}>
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
              <AppText weight={selected ? '600' : '400'} tone={selected ? 'primary' : 'text'}>
                {label}
              </AppText>
              <View
                style={{
                  width: 20,
                  height: 20,
                  borderRadius: 10,
                  borderWidth: selected ? 6 : 1.5,
                  borderColor: selected ? colors.primary : colors.textMuted,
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
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm }}>
                {buckets.map((bucket) => {
                  const selected = draft.minPrice === bucket.min && draft.maxPrice === bucket.max;
                  return (
                    <Chip
                      key={bucketLabel(bucket)}
                      label={bucketLabel(bucket)}
                      selected={selected}
                      onPress={() =>
                        setDraft((d) => ({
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
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm }}>
              {DISCOUNTS.map((pct) => (
                <Chip
                  key={pct}
                  label={`${pct}% or more`}
                  selected={draft.minDiscount === pct}
                  onPress={() =>
                    setDraft((d) => ({ ...d, minDiscount: d.minDiscount === pct ? 0 : pct }))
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
              onValueChange={(inStockOnly) => setDraft((d) => ({ ...d, inStockOnly }))}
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
