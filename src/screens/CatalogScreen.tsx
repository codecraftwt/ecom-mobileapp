import { Boxes, ChevronRight, ScanBarcode, Search } from 'lucide-react-native';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { FlatList, Pressable, View } from 'react-native';
import { ProductImage } from '../components/commerce';
import {
  AppBadge,
  AppButton,
  AppInput,
  AppScreen,
  AppText,
  Chip,
  EmptyState,
  PressableScale,
  Sheet,
  SkeletonList,
  useRefresh,
} from '../components/ui';
import { apiFetch } from '../services/api';
import { useTheme } from '../theme/ThemeProvider';
import { Product } from '../types/platform';
import { errorMessage } from '../utils/errors';
import { formatMoney } from '../utils/format';

const DEBOUNCE_MS = 250;

export function CatalogScreen() {
  const { colors, tints, store, spacing, radius } = useTheme();

  const [query, setQuery] = useState('');
  const [lowStockOnly, setLowStockOnly] = useState(false);
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [selectedSku, setSelectedSku] = useState('');
  const [sheetOpen, setSheetOpen] = useState(false);
  const [adjusting, setAdjusting] = useState<number | null>(null);
  const [adjustError, setAdjustError] = useState('');
  const request = useRef(0);

  /** Runs a search or lookup; only the most recent one may update the list. */
  const run = useCallback(async (fetchItems: () => Promise<Product[]>) => {
    request.current += 1;
    const id = request.current;
    setLoading(true);
    setError('');
    try {
      const items = await fetchItems();
      if (id === request.current) setProducts(items);
    } catch (err) {
      if (id === request.current) setError(errorMessage(err));
    } finally {
      if (id === request.current) setLoading(false);
    }
  }, []);

  const loadProducts = useCallback(
    () =>
      run(async () => {
        const params = new URLSearchParams();
        if (query.trim()) params.set('q', query.trim());
        if (lowStockOnly) params.set('lowStock', 'true');
        const res = await apiFetch<{ success: boolean; data: { items: Product[] } }>(
          `/products?${params.toString()}`,
        );
        return res.data.items;
      }),
    [run, query, lowStockOnly],
  );

  useEffect(() => {
    const timer = setTimeout(() => void loadProducts(), DEBOUNCE_MS);
    return () => clearTimeout(timer);
  }, [loadProducts]);

  const refreshControl = useRefresh(loadProducts);

  async function handleLookup() {
    const code = query.trim();
    if (!code) return;
    await run(async () => {
      const res = await apiFetch<{ success: boolean; data: Product }>(
        `/products/lookup/${encodeURIComponent(code)}`,
      );
      return [res.data];
    });
  }

  async function adjustStock(delta: number) {
    if (!selectedProduct || !selectedSku) return;
    setAdjusting(delta);
    setAdjustError('');
    try {
      const res = await apiFetch<{ success: boolean; data: { product: Product } }>(
        `/products/${selectedProduct._id}/inventory`,
        {
          method: 'POST',
          body: JSON.stringify({
            sku: selectedSku,
            delta,
            reason: delta > 0 ? 'restock' : 'adjustment',
            note: 'Quick mobile adjustment',
          }),
        },
      );
      setSelectedProduct(res.data.product);
      setProducts((prev) =>
        prev.map((p) => (p._id === res.data.product._id ? res.data.product : p)),
      );
    } catch (err) {
      setAdjustError(errorMessage(err));
    } finally {
      setAdjusting(null);
    }
  }

  function openProduct(product: Product) {
    setSelectedProduct(product);
    setSelectedSku(product.variants[0]?.sku || '');
    setAdjustError('');
    setSheetOpen(true);
  }

  return (
    <AppScreen padded={false}>
      <View style={{ padding: spacing.lg, gap: spacing.md }}>
        <View style={{ flexDirection: 'row', gap: spacing.sm }}>
          <AppInput
            icon={Search}
            value={query}
            onChangeText={setQuery}
            onSubmitEditing={() => void handleLookup()}
            placeholder="Title, SKU or barcode"
            autoCorrect={false}
            containerStyle={{ flex: 1, marginBottom: 0 }}
          />
          <AppButton
            label="Look up"
            icon={ScanBarcode}
            size="lg"
            disabled={!query.trim()}
            onPress={() => void handleLookup()}
          />
        </View>
        <View style={{ flexDirection: 'row' }}>
          <Chip
            label="Low on stock"
            selected={lowStockOnly}
            onPress={() => setLowStockOnly((v) => !v)}
          />
        </View>
        {error ? (
          <AppText variant="bodySm" tone="error" accessibilityLiveRegion="polite">
            {error}
          </AppText>
        ) : null}
      </View>

      {loading && products.length === 0 ? (
        <View style={{ paddingHorizontal: spacing.lg }}>
          <SkeletonList />
        </View>
      ) : (
        <FlatList
          data={products}
          keyExtractor={(item) => item._id}
          refreshControl={refreshControl}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
          style={{ opacity: loading ? 0.6 : 1 }}
          contentContainerStyle={{
            paddingHorizontal: spacing.lg,
            paddingBottom: spacing.xl,
            gap: spacing.md,
          }}
          ListEmptyComponent={
            error ? undefined : (
              <EmptyState
                icon={Boxes}
                title="No products found"
                message="Add products in the web admin or change your search."
              />
            )
          }
          renderItem={({ item }) => {
            const totalStock = item.variants.reduce((sum, v) => sum + v.stockQty, 0);
            const hasLow = item.variants.some((v) => v.stockQty <= v.lowStockThreshold);
            const minPrice = Math.min(...item.variants.map((v) => v.price));

            return (
              <PressableScale
                onPress={() => openProduct(item)}
                accessibilityLabel={`${item.title}, ${totalStock} in stock`}
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: spacing.md,
                  padding: spacing.md,
                  backgroundColor: colors.surface,
                  borderRadius: radius.lg,
                }}
              >
                <ProductImage
                  uri={item.images[0]}
                  title={item.title}
                  iconSize={26}
                  style={{ width: 64, height: 74, borderRadius: radius.md }}
                />
                <View style={{ flex: 1, gap: 3 }}>
                  <AppText numberOfLines={1}>{item.title}</AppText>
                  <AppText variant="caption" tone="muted" numberOfLines={1}>
                    {item.variants.map((v) => v.sku).join(', ')}
                  </AppText>
                  <View
                    style={{
                      flexDirection: 'row',
                      alignItems: 'center',
                      gap: spacing.md,
                      marginTop: 2,
                    }}
                  >
                    <AppText variant="h3">{formatMoney(minPrice, store)}</AppText>
                    <AppBadge
                      label={`${totalStock} in stock`}
                      tone={hasLow ? 'warning' : 'success'}
                    />
                  </View>
                </View>
                <ChevronRight size={18} color={colors.textMuted} />
              </PressableScale>
            );
          }}
        />
      )}

      <Sheet
        visible={sheetOpen}
        title={selectedProduct?.title ?? ''}
        onClose={() => setSheetOpen(false)}
        footer={
          <AppButton label="Done" onPress={() => setSheetOpen(false)} style={{ flex: 1 }} />
        }
      >
        <View style={{ gap: spacing.md }}>
          <AppText tone="muted">Choose an option, then adjust its stock.</AppText>

          {selectedProduct?.variants.map((v) => {
            const active = v.sku === selectedSku;
            return (
              <Pressable
                key={v.sku}
                onPress={() => setSelectedSku(v.sku)}
                accessibilityRole="radio"
                accessibilityState={{ checked: active }}
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: spacing.md,
                  borderWidth: 1.5,
                  borderColor: active ? colors.primary : colors.border,
                  backgroundColor: active ? tints.primarySoft : colors.surface,
                  borderRadius: radius.md,
                  padding: spacing.md,
                }}
              >
                <View style={{ flex: 1 }}>
                  <AppText weight="600">{v.title}</AppText>
                  <AppText variant="caption" tone="muted">
                    {v.sku}
                  </AppText>
                </View>
                <AppText variant="h2" accessibilityLabel={`${v.stockQty} in stock`}>
                  {v.stockQty}
                </AppText>
              </Pressable>
            );
          })}

          {adjustError ? (
            <AppText variant="bodySm" tone="error" accessibilityLiveRegion="polite">
              {adjustError}
            </AppText>
          ) : null}

          <View style={{ flexDirection: 'row', gap: spacing.sm }}>
            {[-1, 1, 5].map((delta) => (
              <AppButton
                key={delta}
                label={delta > 0 ? `+${delta}` : `−${Math.abs(delta)}`}
                variant={delta > 0 ? 'soft' : 'outline'}
                loading={adjusting === delta}
                disabled={adjusting !== null && adjusting !== delta}
                onPress={() => void adjustStock(delta)}
                style={{ flex: 1 }}
              />
            ))}
          </View>
        </View>
      </Sheet>
    </AppScreen>
  );
}
