import { Boxes, Package, RefreshCw, ScanBarcode, Search } from 'lucide-react-native';
import React, { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, FlatList, Image, Modal, TouchableOpacity, View } from 'react-native';
import {
  AppBadge,
  AppButton,
  AppCard,
  AppInput,
  AppScreen,
  AppText,
  EmptyState,
} from '../components/ui';
import { ApiClientError, apiFetch, resolveMediaUrl } from '../services/api';
import { useTheme } from '../theme/ThemeProvider';
import { Product } from '../types/platform';

export function CatalogScreen() {
  const { colors, store, spacing, radius } = useTheme();
  const currency = store?.currencySymbol || '$';

  const [query, setQuery] = useState('');
  const [lowStockOnly, setLowStockOnly] = useState(false);
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [selectedSku, setSelectedSku] = useState('');
  const [adjusting, setAdjusting] = useState(false);

  const loadProducts = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = new URLSearchParams();
      if (query.trim()) params.set('q', query.trim());
      if (lowStockOnly) params.set('lowStock', 'true');
      const res = await apiFetch<{ success: boolean; data: { items: Product[] } }>(
        `/products?${params.toString()}`,
      );
      setProducts(res.data.items);
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Failed to load catalog');
    } finally {
      setLoading(false);
    }
  }, [query, lowStockOnly]);

  useEffect(() => {
    void loadProducts();
  }, [loadProducts]);

  async function handleLookup() {
    if (!query.trim()) return;
    setLoading(true);
    setError('');
    try {
      const res = await apiFetch<{ success: boolean; data: Product }>(
        `/products/lookup/${encodeURIComponent(query.trim())}`,
      );
      setProducts([res.data]);
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'SKU/Barcode not found');
    } finally {
      setLoading(false);
    }
  }

  async function adjustStock(delta: number) {
    if (!selectedProduct || !selectedSku) return;
    setAdjusting(true);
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
      setError(err instanceof ApiClientError ? err.message : 'Stock adjustment failed');
    } finally {
      setAdjusting(false);
    }
  }

  return (
    <AppScreen>
      <View style={{ flexDirection: 'row', gap: spacing.sm, marginBottom: spacing.sm }}>
        <AppInput
          icon={Search}
          value={query}
          onChangeText={setQuery}
          placeholder="Search title, SKU, or barcode..."
          containerStyle={{ flex: 1, marginBottom: 0 }}
        />
        <AppButton label="Lookup" icon={ScanBarcode} onPress={() => void handleLookup()} />
      </View>

      <View
        style={{
          flexDirection: 'row',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginBottom: spacing.md,
        }}
      >
        <TouchableOpacity onPress={() => setLowStockOnly((v) => !v)}>
          <AppBadge
            label={lowStockOnly ? 'Showing Low Stock' : 'Filter: Low Stock'}
            tone={lowStockOnly ? 'warning' : 'neutral'}
          />
        </TouchableOpacity>

        <TouchableOpacity
          onPress={() => void loadProducts()}
          style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.xs }}
        >
          <RefreshCw size={14} color={colors.primary} />
          <AppText variant="bodySm" tone="primary" weight="600">
            Refresh
          </AppText>
        </TouchableOpacity>
      </View>

      {error ? (
        <AppText variant="bodySm" tone="error" style={{ marginBottom: spacing.sm }}>
          {error}
        </AppText>
      ) : null}

      {loading ? (
        <ActivityIndicator color={colors.primary} style={{ marginTop: spacing.xl }} />
      ) : (
        <FlatList
          data={products}
          keyExtractor={(item) => item._id}
          contentContainerStyle={{ gap: spacing.md, paddingBottom: spacing.xl }}
          ListEmptyComponent={
            <EmptyState
              icon={Boxes}
              title="No products found"
              message="Add products in the Web Admin or adjust your search."
            />
          }
          renderItem={({ item }) => {
            const totalStock = item.variants.reduce((sum, v) => sum + v.stockQty, 0);
            const hasLow = item.variants.some((v) => v.stockQty <= v.lowStockThreshold);
            const minPrice = Math.min(...item.variants.map((v) => v.price));

            return (
              <TouchableOpacity
                activeOpacity={0.85}
                onPress={() => {
                  setSelectedProduct(item);
                  setSelectedSku(item.variants[0]?.sku || '');
                }}
              >
                <AppCard style={{ flexDirection: 'row', gap: spacing.md, alignItems: 'center' }}>
                  {item.images[0] ? (
                    <Image
                      source={{ uri: resolveMediaUrl(item.images[0]) }}
                      style={{ width: 52, height: 52, borderRadius: radius.sm }}
                    />
                  ) : (
                    <View
                      style={{
                        width: 52,
                        height: 52,
                        borderRadius: radius.sm,
                        backgroundColor: colors.background,
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                    >
                      <Package size={22} color={colors.textMuted} />
                    </View>
                  )}
                  <View style={{ flex: 1, gap: 2 }}>
                    <AppText variant="h3">{item.title}</AppText>
                    <AppText variant="caption" tone="muted">
                      {item.variants.map((v) => v.sku).join(', ')}
                    </AppText>
                    <View
                      style={{
                        flexDirection: 'row',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        marginTop: spacing.xs,
                      }}
                    >
                      <AppText variant="body" weight="700" tone="primary">
                        {currency}
                        {minPrice.toFixed(2)}
                      </AppText>
                      <AppBadge
                        label={`${totalStock} in stock`}
                        tone={hasLow ? 'warning' : 'success'}
                      />
                    </View>
                  </View>
                </AppCard>
              </TouchableOpacity>
            );
          }}
        />
      )}

      <Modal visible={Boolean(selectedProduct)} transparent animationType="slide">
        <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' }}>
          <View
            style={{
              backgroundColor: colors.surface,
              borderTopLeftRadius: radius.lg,
              borderTopRightRadius: radius.lg,
              borderWidth: 1,
              borderColor: colors.border,
              padding: spacing.xl,
              gap: spacing.md,
            }}
          >
            <AppText variant="h2">{selectedProduct?.title}</AppText>
            <AppText variant="bodySm" tone="muted">
              Select a variant to adjust stock:
            </AppText>

            {selectedProduct?.variants.map((v) => {
              const active = v.sku === selectedSku;
              return (
                <TouchableOpacity
                  key={v.sku}
                  onPress={() => setSelectedSku(v.sku)}
                  style={{
                    flexDirection: 'row',
                    justifyContent: 'space-between',
                    borderWidth: 1,
                    borderColor: active ? colors.primary : colors.border,
                    backgroundColor: colors.background,
                    borderRadius: radius.md,
                    padding: spacing.md,
                  }}
                >
                  <AppText variant="bodySm" weight="600">
                    {v.sku} ({v.title})
                  </AppText>
                  <AppText variant="bodySm" weight="700" tone="primary">
                    Qty: {v.stockQty}
                  </AppText>
                </TouchableOpacity>
              );
            })}

            <View style={{ flexDirection: 'row', gap: spacing.sm }}>
              <AppButton
                label="-1"
                variant="danger"
                loading={adjusting}
                onPress={() => void adjustStock(-1)}
                style={{ flex: 1 }}
              />
              <AppButton
                label="+1"
                variant="outline"
                loading={adjusting}
                onPress={() => void adjustStock(1)}
                style={{ flex: 1 }}
              />
              <AppButton
                label="+5"
                variant="outline"
                loading={adjusting}
                onPress={() => void adjustStock(5)}
                style={{ flex: 1 }}
              />
            </View>

            <AppButton label="Done" onPress={() => setSelectedProduct(null)} fullWidth />
          </View>
        </View>
      </Modal>
    </AppScreen>
  );
}
