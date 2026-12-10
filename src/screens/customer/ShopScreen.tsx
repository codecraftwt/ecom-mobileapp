import { Package, Search, ShoppingBag } from 'lucide-react-native';
import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Image,
  ScrollView,
  TouchableOpacity,
  View,
} from 'react-native';
import {
  AppBadge,
  AppCard,
  AppInput,
  AppScreen,
  AppText,
  EmptyState,
} from '../../components/ui';
import { apiFetch, resolveMediaUrl } from '../../services/api';
import { useTheme } from '../../theme/ThemeProvider';
import { Product } from '../../types/platform';

interface CategoryItem {
  _id: string;
  name: string;
}

export function ShopScreen({
  onSelectProduct,
}: {
  onSelectProduct: (product: Product) => void;
}) {
  const { colors, store, spacing, radius } = useTheme();
  const currency = store?.currencySymbol || '$';

  const [query, setQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('');
  const [categories, setCategories] = useState<CategoryItem[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(false);

  const loadCatalog = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (query.trim()) params.set('q', query.trim());
      if (selectedCategory) params.set('categoryId', selectedCategory);

      const [prodRes, catRes] = await Promise.all([
        apiFetch<{ success: boolean; data: { items: Product[] } }>(
          `/storefront/products?${params.toString()}`,
        ),
        apiFetch<{ success: boolean; data: CategoryItem[] }>('/storefront/categories'),
      ]);
      setProducts(prodRes.data.items);
      setCategories(catRes.data);
    } finally {
      setLoading(false);
    }
  }, [query, selectedCategory]);

  useEffect(() => {
    void loadCatalog();
  }, [loadCatalog]);

  return (
    <AppScreen>
      <AppInput
        icon={Search}
        value={query}
        onChangeText={setQuery}
        placeholder="Search products..."
        containerStyle={{ marginBottom: spacing.sm }}
      />

      <View style={{ marginBottom: spacing.md }}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ gap: spacing.sm }}
        >
          {[{ _id: '', name: 'All' }, ...categories].map((cat) => {
            const active = selectedCategory === cat._id;
            return (
              <TouchableOpacity
                key={cat._id || 'all'}
                onPress={() => setSelectedCategory(cat._id)}
                style={{
                  paddingHorizontal: spacing.md,
                  paddingVertical: spacing.xs + 2,
                  borderRadius: radius.full,
                  borderWidth: 1,
                  borderColor: active ? colors.primary : colors.border,
                  backgroundColor: active ? colors.primary : colors.surface,
                }}
              >
                <AppText
                  variant="caption"
                  weight="600"
                  tone={active ? 'primaryForeground' : 'muted'}
                >
                  {cat.name}
                </AppText>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>

      {loading ? (
        <ActivityIndicator color={colors.primary} style={{ marginTop: spacing.xl }} />
      ) : (
        <FlatList
          data={products}
          numColumns={2}
          keyExtractor={(item) => item._id}
          columnWrapperStyle={{ gap: spacing.md }}
          contentContainerStyle={{ gap: spacing.md, paddingBottom: spacing.xl }}
          ListEmptyComponent={
            <EmptyState
              icon={ShoppingBag}
              title="No products found"
              message="Try clearing your search or checking another category."
              actionLabel="Reset Filters"
              onAction={() => {
                setQuery('');
                setSelectedCategory('');
              }}
            />
          }
          renderItem={({ item }) => {
            const minPrice = Math.min(...item.variants.map((v) => v.price));
            const totalStock = item.variants.reduce((sum, v) => sum + v.stockQty, 0);

            return (
              <TouchableOpacity
                activeOpacity={0.85}
                style={{ flex: 1, maxWidth: '48.5%' }}
                onPress={() => onSelectProduct(item)}
              >
                <AppCard padded={false} style={{ overflow: 'hidden' }}>
                  {item.images[0] ? (
                    <Image
                      source={{ uri: resolveMediaUrl(item.images[0]) }}
                      style={{ width: '100%', height: 132, backgroundColor: colors.background }}
                      resizeMode="cover"
                    />
                  ) : (
                    <View
                      style={{
                        width: '100%',
                        height: 132,
                        backgroundColor: colors.background,
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                    >
                      <Package size={32} color={colors.textMuted} />
                    </View>
                  )}

                  <View style={{ padding: spacing.md, gap: spacing.xs }}>
                    <AppText variant="bodySm" weight="600" numberOfLines={2}>
                      {item.title}
                    </AppText>
                    <AppText variant="h3" tone="primary">
                      {currency}
                      {minPrice.toFixed(2)}
                    </AppText>
                    <AppBadge
                      label={totalStock > 0 ? 'In Stock' : 'Out of Stock'}
                      tone={totalStock > 0 ? 'success' : 'error'}
                    />
                  </View>
                </AppCard>
              </TouchableOpacity>
            );
          }}
        />
      )}
    </AppScreen>
  );
}
