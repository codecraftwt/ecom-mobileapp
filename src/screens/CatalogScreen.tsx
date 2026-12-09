import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Image,
  Modal,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { ApiClientError, apiFetch, resolveMediaUrl } from '../services/api';
import { useTheme } from '../theme/ThemeProvider';
import { Product } from '../types/platform';

export function CatalogScreen() {
  const { colors, store } = useTheme();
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
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={styles.searchRow}>
        <TextInput
          value={query}
          onChangeText={setQuery}
          placeholder="Search title, SKU, or barcode..."
          placeholderTextColor={colors.textMuted}
          style={[
            styles.searchInput,
            { backgroundColor: colors.surface, borderColor: colors.border, color: colors.text },
          ]}
        />
        <TouchableOpacity
          onPress={() => void handleLookup()}
          style={[styles.lookupBtn, { backgroundColor: colors.primary }]}
        >
          <Text style={{ color: colors.primaryForeground, fontWeight: '600', fontSize: 13 }}>
            Lookup
          </Text>
        </TouchableOpacity>
      </View>

      <View style={styles.filterRow}>
        <TouchableOpacity
          onPress={() => setLowStockOnly((v) => !v)}
          style={[
            styles.chip,
            {
              borderColor: lowStockOnly ? colors.warning : colors.border,
              backgroundColor: lowStockOnly ? colors.surface : colors.background,
            },
          ]}
        >
          <Text style={{ color: lowStockOnly ? colors.warning : colors.textMuted, fontSize: 12 }}>
            {lowStockOnly ? 'Showing Low Stock' : 'Filter: Low Stock'}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity onPress={() => void loadProducts()}>
          <Text style={{ color: colors.primary, fontSize: 13, fontWeight: '600' }}>Refresh</Text>
        </TouchableOpacity>
      </View>

      {error ? (
        <Text style={{ color: colors.error, marginBottom: 8, fontSize: 13 }}>{error}</Text>
      ) : null}

      {loading ? (
        <ActivityIndicator color={colors.primary} style={{ marginTop: 24 }} />
      ) : (
        <FlatList
          data={products}
          keyExtractor={(item) => item._id}
          contentContainerStyle={{ gap: 10, paddingBottom: 20 }}
          ListEmptyComponent={
            <Text style={{ color: colors.textMuted, textAlign: 'center', marginTop: 32 }}>
              No products found.
            </Text>
          }
          renderItem={({ item }) => {
            const totalStock = item.variants.reduce((sum, v) => sum + v.stockQty, 0);
            const hasLow = item.variants.some((v) => v.stockQty <= v.lowStockThreshold);
            const minPrice = Math.min(...item.variants.map((v) => v.price));

            return (
              <TouchableOpacity
                onPress={() => {
                  setSelectedProduct(item);
                  setSelectedSku(item.variants[0]?.sku || '');
                }}
                style={[
                  styles.card,
                  { backgroundColor: colors.surface, borderColor: colors.border },
                ]}
              >
                {item.images[0] ? (
                  <Image
                    source={{ uri: resolveMediaUrl(item.images[0]) }}
                    style={styles.thumb}
                  />
                ) : null}
                <View style={{ flex: 1 }}>
                  <Text style={[styles.title, { color: colors.text }]}>{item.title}</Text>
                  <Text style={{ color: colors.textMuted, fontSize: 12, marginTop: 2 }}>
                    {item.variants.map((v) => v.sku).join(', ')}
                  </Text>
                  <View style={styles.metaRow}>
                    <Text style={{ color: colors.text, fontWeight: '700' }}>
                      {currency}
                      {minPrice.toFixed(2)}
                    </Text>
                    <Text
                      style={{
                        fontSize: 12,
                        fontWeight: '600',
                        color: hasLow ? colors.warning : colors.success,
                      }}
                    >
                      {totalStock} in stock
                    </Text>
                  </View>
                </View>
              </TouchableOpacity>
            );
          }}
        />
      )}

      <Modal visible={Boolean(selectedProduct)} transparent animationType="slide">
        <View style={styles.modalBackdrop}>
          <View
            style={[
              styles.modalCard,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}
          >
            <Text style={[styles.modalTitle, { color: colors.text }]}>
              {selectedProduct?.title}
            </Text>
            <Text style={{ color: colors.textMuted, fontSize: 13, marginBottom: 12 }}>
              Select a variant to adjust stock:
            </Text>

            {selectedProduct?.variants.map((v) => {
              const active = v.sku === selectedSku;
              return (
                <TouchableOpacity
                  key={v.sku}
                  onPress={() => setSelectedSku(v.sku)}
                  style={[
                    styles.variantRow,
                    {
                      borderColor: active ? colors.primary : colors.border,
                      backgroundColor: colors.background,
                    },
                  ]}
                >
                  <Text style={{ color: colors.text, fontWeight: '600' }}>
                    {v.sku} ({v.title})
                  </Text>
                  <Text style={{ color: colors.primary, fontWeight: '700' }}>
                    Qty: {v.stockQty}
                  </Text>
                </TouchableOpacity>
              );
            })}

            <View style={styles.adjustRow}>
              <TouchableOpacity
                disabled={adjusting}
                onPress={() => void adjustStock(-1)}
                style={[styles.adjustBtn, { borderColor: colors.error }]}
              >
                <Text style={{ color: colors.error, fontWeight: '700', fontSize: 16 }}>-1</Text>
              </TouchableOpacity>
              <TouchableOpacity
                disabled={adjusting}
                onPress={() => void adjustStock(1)}
                style={[styles.adjustBtn, { borderColor: colors.success }]}
              >
                <Text style={{ color: colors.success, fontWeight: '700', fontSize: 16 }}>+1</Text>
              </TouchableOpacity>
              <TouchableOpacity
                disabled={adjusting}
                onPress={() => void adjustStock(5)}
                style={[styles.adjustBtn, { borderColor: colors.primary }]}
              >
                <Text style={{ color: colors.primary, fontWeight: '700', fontSize: 16 }}>+5</Text>
              </TouchableOpacity>
            </View>

            <TouchableOpacity
              onPress={() => setSelectedProduct(null)}
              style={[styles.closeBtn, { backgroundColor: colors.primary }]}
            >
              <Text style={{ color: colors.primaryForeground, fontWeight: '600' }}>Done</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 16 },
  searchRow: { flexDirection: 'row', gap: 8, marginBottom: 10 },
  searchInput: {
    flex: 1,
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
    fontSize: 14,
  },
  lookupBtn: {
    borderRadius: 8,
    paddingHorizontal: 14,
    justifyContent: 'center',
  },
  filterRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  chip: {
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  card: {
    flexDirection: 'row',
    gap: 12,
    borderWidth: 1,
    borderRadius: 12,
    padding: 12,
    alignItems: 'center',
  },
  thumb: { width: 52, height: 52, borderRadius: 8 },
  title: { fontSize: 15, fontWeight: '600' },
  metaRow: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 6 },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'flex-end',
  },
  modalCard: {
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    borderWidth: 1,
    padding: 20,
  },
  modalTitle: { fontSize: 18, fontWeight: '700', marginBottom: 4 },
  variantRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    borderWidth: 1,
    borderRadius: 8,
    padding: 12,
    marginBottom: 8,
  },
  adjustRow: { flexDirection: 'row', gap: 10, marginVertical: 12 },
  adjustBtn: {
    flex: 1,
    borderWidth: 1,
    borderRadius: 8,
    paddingVertical: 10,
    alignItems: 'center',
  },
  closeBtn: { borderRadius: 8, paddingVertical: 12, alignItems: 'center' },
});
