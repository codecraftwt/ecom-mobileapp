import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Image,
  Modal,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { ApiClientError, apiFetch, resolveMediaUrl } from '../../services/api';
import { useTheme } from '../../theme/ThemeProvider';
import { Product } from '../../types/platform';

export function ShopScreen() {
  const { colors, store } = useTheme();
  const currency = store?.currencySymbol || '$';

  const [query, setQuery] = useState('');
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(false);
  const [selected, setSelected] = useState<Product | null>(null);
  const [selectedSku, setSelectedSku] = useState('');
  const [adding, setAdding] = useState(false);

  const loadProducts = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (query.trim()) params.set('q', query.trim());
      const res = await apiFetch<{ success: boolean; data: { items: Product[] } }>(
        `/storefront/products?${params.toString()}`,
      );
      setProducts(res.data.items);
    } finally {
      setLoading(false);
    }
  }, [query]);

  useEffect(() => {
    void loadProducts();
  }, [loadProducts]);

  async function addToCart() {
    if (!selected || !selectedSku) return;
    setAdding(true);
    try {
      await apiFetch('/storefront/cart', {
        method: 'PUT',
        body: JSON.stringify({
          productId: selected._id,
          sku: selectedSku,
          quantity: 1,
        }),
      });
      setSelected(null);
      Alert.alert('Added to Cart', `${selected.title} (${selectedSku}) added to your cart.`);
    } catch (err) {
      Alert.alert('Error', err instanceof ApiClientError ? err.message : 'Unable to add item');
    } finally {
      setAdding(false);
    }
  }

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <TextInput
        value={query}
        onChangeText={setQuery}
        placeholder="Search products..."
        placeholderTextColor={colors.textMuted}
        style={[
          styles.search,
          { backgroundColor: colors.surface, borderColor: colors.border, color: colors.text },
        ]}
      />

      {loading ? (
        <ActivityIndicator color={colors.primary} style={{ marginTop: 24 }} />
      ) : (
        <FlatList
          data={products}
          keyExtractor={(item) => item._id}
          contentContainerStyle={{ gap: 10, paddingBottom: 20 }}
          ListEmptyComponent={
            <Text style={{ color: colors.textMuted, textAlign: 'center', marginTop: 32 }}>
              No active products available yet.
            </Text>
          }
          renderItem={({ item }) => {
            const minPrice = Math.min(...item.variants.map((v) => v.price));
            return (
              <TouchableOpacity
                onPress={() => {
                  setSelected(item);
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
                  <Text style={{ color: colors.primary, fontWeight: '700', marginTop: 4 }}>
                    {currency}
                    {minPrice.toFixed(2)}
                  </Text>
                </View>
              </TouchableOpacity>
            );
          }}
        />
      )}

      <Modal visible={Boolean(selected)} transparent animationType="slide">
        <View style={styles.modalBackdrop}>
          <View
            style={[
              styles.modalCard,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}
          >
            <Text style={[styles.modalTitle, { color: colors.text }]}>{selected?.title}</Text>
            <Text style={{ color: colors.textMuted, fontSize: 13, marginBottom: 12 }}>
              Choose an option:
            </Text>

            {selected?.variants.map((v) => {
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
                    {v.title} ({v.sku})
                  </Text>
                  <Text style={{ color: colors.primary, fontWeight: '700' }}>
                    {currency}
                    {v.price.toFixed(2)}
                  </Text>
                </TouchableOpacity>
              );
            })}

            <View style={{ flexDirection: 'row', gap: 10, marginTop: 12 }}>
              <TouchableOpacity
                onPress={() => setSelected(null)}
                style={[styles.btn, { borderColor: colors.border, borderWidth: 1 }]}
              >
                <Text style={{ color: colors.text }}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                disabled={adding}
                onPress={() => void addToCart()}
                style={[styles.btn, { backgroundColor: colors.primary }]}
              >
                <Text style={{ color: colors.primaryForeground, fontWeight: '600' }}>
                  {adding ? 'Adding...' : 'Add to Cart'}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 16 },
  search: {
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    marginBottom: 12,
    fontSize: 14,
  },
  card: {
    flexDirection: 'row',
    gap: 12,
    borderWidth: 1,
    borderRadius: 12,
    padding: 12,
    alignItems: 'center',
  },
  thumb: { width: 56, height: 56, borderRadius: 8 },
  title: { fontSize: 15, fontWeight: '600' },
  modalBackdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' },
  modalCard: { borderTopLeftRadius: 20, borderTopRightRadius: 20, borderWidth: 1, padding: 20 },
  modalTitle: { fontSize: 18, fontWeight: '700', marginBottom: 4 },
  variantRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    borderWidth: 1,
    borderRadius: 8,
    padding: 12,
    marginBottom: 8,
  },
  btn: { flex: 1, borderRadius: 8, paddingVertical: 12, alignItems: 'center' },
});
