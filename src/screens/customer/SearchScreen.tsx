import { ArrowLeft, Clock, LayoutGrid, SearchX, X } from 'lucide-react-native';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { PriceRow, ProductImage, ProductRail } from '../../components/commerce';
import {
  AppScreen,
  AppText,
  Chip,
  EmptyState,
  ErrorState,
  HeaderFade,
  IconButton,
  SectionHeader,
  SkeletonList,
} from '../../components/ui';
import { useNavStore } from '../../navigation/useNavStore';
import { fetchProducts, useCatalogStore } from '../../stores/useCatalogStore';
import { useShopper, useShopperStore } from '../../stores/useShopperStore';
import { useTheme } from '../../theme/ThemeProvider';
import { Product } from '../../types/platform';
import { galleryImages, summarize } from '../../utils/product';

const DEBOUNCE_MS = 280;
const MAX_SUGGESTIONS = 8;

function TextRow({
  icon,
  label,
  onPress,
}: {
  icon: React.ReactNode;
  label: string;
  onPress: () => void;
}) {
  const { spacing } = useTheme();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={({ pressed }) => ({
        flex: 1,
        minHeight: 48,
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacing.md,
        opacity: pressed ? 0.5 : 1,
      })}
    >
      {icon}
      <AppText numberOfLines={1} style={{ flex: 1 }}>
        {label}
      </AppText>
    </Pressable>
  );
}

export function SearchScreen({ initialQuery = '' }: { initialQuery?: string }) {
  const { colors, radius, spacing, typography, mode } = useTheme();
  const insets = useSafeAreaInsets();
  const push = useNavStore(s => s.push);
  const pop = useNavStore(s => s.pop);
  const categories = useCatalogStore(s => s.categories);
  const products = useCatalogStore(s => s.products);
  const recentSearches = useShopper(s => s.recentSearches);
  const recentlyViewed = useShopper(s => s.recentlyViewed);
  const { addSearch, removeSearch, clearSearches } = useShopperStore.getState();

  const [query, setQuery] = useState(initialQuery);
  const [results, setResults] = useState<Product[]>([]);
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>(
    'loading',
  );
  const [attempt, setAttempt] = useState(0);
  const input = useRef<React.ComponentRef<typeof TextInput>>(null);
  const term = query.trim();

  useEffect(() => {
    setStatus('loading');
    if (!term) {
      setResults([]);
      return undefined;
    }
    let stale = false;
    const timer = setTimeout(() => {
      // Only the suggestions are shown here; "See all" opens the full, paged list.
      fetchProducts({ q: term, limit: MAX_SUGGESTIONS })
        .then(items => {
          if (stale) return;
          setResults(items);
          setStatus('ready');
        })
        .catch(() => {
          if (!stale) setStatus('error');
        });
    }, DEBOUNCE_MS);
    return () => {
      stale = true;
      clearTimeout(timer);
    };
  }, [term, attempt]);

  // Asking for the keyboard mid-transition makes the slide-in stutter, so wait for it to land.
  useEffect(() => {
    const timer = setTimeout(() => input.current?.focus(), 350);
    return () => clearTimeout(timer);
  }, []);

  const matchingCategories = useMemo(
    () =>
      term
        ? categories.filter(c =>
            c.name.toLowerCase().includes(term.toLowerCase()),
          )
        : [],
    [categories, term],
  );

  const popularTags = useMemo(() => {
    const counts = new Map<string, number>();
    products.forEach(p =>
      p.tags?.forEach(t => counts.set(t, (counts.get(t) ?? 0) + 1)),
    );
    return [...counts.entries()]
      .sort((a, b) => b[1] - a[1])
      .slice(0, 8)
      .map(([tag]) => tag);
  }, [products]);

  function submit(value: string) {
    const text = value.trim();
    if (!text) return;
    addSearch(text);
    push({ name: 'listing', title: text, q: text });
  }

  const header = (
    <View
      style={{
        paddingTop: insets.top + spacing.xs,
        paddingBottom: spacing.sm,
        paddingLeft: spacing.xs,
        paddingRight: spacing.lg,
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: colors.surface,
        borderBottomWidth: 1,
        borderBottomColor: colors.border,
      }}
    >
      <HeaderFade />
      <IconButton
        icon={ArrowLeft}
        label="Go back"
        onPress={pop}
        style={{
          backgroundColor: colors.surface,
          width: 40,
          height: 40,
          marginHorizontal: 4,
        }}
      />
      <View
        style={{
          flex: 1,
          height: 46,
          flexDirection: 'row',
          alignItems: 'center',
          borderRadius: radius.md,
          backgroundColor: colors.surface,
          borderWidth: 1,
          borderColor: mode === 'dark' ? colors.border : 'rgba(0,0,0,0.08)',
          paddingLeft: spacing.md,
        }}
      >
        <TextInput
          ref={input}
          value={query}
          onChangeText={setQuery}
          onSubmitEditing={() => submit(query)}
          placeholder="Search for products"
          accessibilityLabel="Search for products"
          placeholderTextColor={colors.textMuted}
          selectionColor={colors.primary}
          returnKeyType="search"
          autoCorrect={false}
          maxFontSizeMultiplier={1.35}
          style={[
            typography.input,
            { flex: 1, color: colors.text, paddingVertical: 0 },
          ]}
        />
        {query ? (
          <IconButton
            icon={X}
            size={18}
            label="Clear search"
            onPress={() => setQuery('')}
          />
        ) : null}
      </View>
    </View>
  );

  function renderDiscovery() {
    if (
      recentSearches.length +
        popularTags.length +
        categories.length +
        recentlyViewed.length ===
      0
    ) {
      return (
        <EmptyState
          icon={LayoutGrid}
          title="What are you after?"
          message="Type a product name above and matches will appear here."
        />
      );
    }
    return (
      <View style={{ gap: spacing.xl }}>
        {recentSearches.length > 0 ? (
          <View style={{ gap: spacing.xs }}>
            <SectionHeader
              title="Recent searches"
              actionLabel="Clear"
              onAction={clearSearches}
            />
            {recentSearches.map(t => (
              <View
                key={t}
                style={{ flexDirection: 'row', alignItems: 'center' }}
              >
                <TextRow
                  icon={<Clock size={17} color={colors.textMuted} />}
                  label={t}
                  onPress={() => submit(t)}
                />
                <IconButton
                  icon={X}
                  size={16}
                  color={colors.textMuted}
                  label={`Remove ${t} from recent searches`}
                  onPress={() => removeSearch(t)}
                />
              </View>
            ))}
          </View>
        ) : null}

        {categories.length > 0 ? (
          <View style={{ gap: spacing.md }}>
            <SectionHeader title="Categories" />
            <View
              style={{
                flexDirection: 'row',
                flexWrap: 'wrap',
                gap: spacing.sm,
              }}
            >
              {categories.map(c => (
                <Chip
                  key={c._id}
                  label={c.name}
                  onPress={() =>
                    push({ name: 'listing', title: c.name, categoryId: c._id })
                  }
                />
              ))}
            </View>
          </View>
        ) : null}

        {popularTags.length > 0 ? (
          <View style={{ gap: spacing.md }}>
            <SectionHeader title="Try searching for" />
            <View
              style={{
                flexDirection: 'row',
                flexWrap: 'wrap',
                gap: spacing.sm,
              }}
            >
              {popularTags.map(tag => (
                <Chip key={tag} label={tag} onPress={() => submit(tag)} />
              ))}
            </View>
          </View>
        ) : null}

        {recentlyViewed.length > 0 ? (
          <View style={{ gap: spacing.md }}>
            <SectionHeader title="Recently viewed" />
            <View style={{ marginHorizontal: -spacing.lg }}>
              <ProductRail products={recentlyViewed} />
            </View>
          </View>
        ) : null}
      </View>
    );
  }

  function renderResults() {
    if (status === 'error')
      return <ErrorState onRetry={() => setAttempt(n => n + 1)} />;
    if (status === 'loading' && results.length === 0) return <SkeletonList />;
    if (results.length === 0 && matchingCategories.length === 0) {
      return (
        <EmptyState
          icon={SearchX}
          title={`Nothing found for "${term}"`}
          message="Check the spelling or try a broader word."
        />
      );
    }
    return (
      <View>
        {matchingCategories.map(c => (
          <TextRow
            key={c._id}
            icon={<LayoutGrid size={17} color={colors.textMuted} />}
            label={`Everything in ${c.name}`}
            onPress={() =>
              push({ name: 'listing', title: c.name, categoryId: c._id })
            }
          />
        ))}
        {results.slice(0, MAX_SUGGESTIONS).map(product => {
          const info = summarize(product);
          return (
            <Pressable
              key={product._id}
              onPress={() => {
                addSearch(term);
                push({ name: 'product', product });
              }}
              accessibilityRole="button"
              accessibilityLabel={product.title}
              style={({ pressed }) => ({
                flexDirection: 'row',
                alignItems: 'center',
                gap: spacing.md,
                paddingVertical: spacing.sm,
                opacity: pressed ? 0.5 : 1,
              })}
            >
              <ProductImage
                uri={galleryImages(product)[0]}
                title={product.title}
                iconSize={22}
                style={{ width: 52, height: 60, borderRadius: radius.sm }}
              />
              <View style={{ flex: 1, gap: 2 }}>
                <AppText numberOfLines={1}>{product.title}</AppText>
                <PriceRow
                  price={info.price}
                  compareAtPrice={info.compareAtPrice}
                  discount={info.discount}
                />
              </View>
            </Pressable>
          );
        })}
        {results.length > 0 ? (
          <Pressable
            onPress={() => submit(term)}
            accessibilityRole="button"
            style={{ minHeight: 52, justifyContent: 'center' }}
          >
            <AppText weight="600" tone="primary">
              {`See all results for "${term}"`}
            </AppText>
          </Pressable>
        ) : null}
      </View>
    );
  }

  return (
    <AppScreen
      scroll
      header={header}
      style={{ backgroundColor: colors.surface }}
      contentContainerStyle={{ paddingBottom: insets.bottom + spacing.xl }}
    >
      {term ? renderResults() : renderDiscovery()}
    </AppScreen>
  );
}
