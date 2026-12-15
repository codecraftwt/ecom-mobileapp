import { Heart } from 'lucide-react-native';
import React, { useEffect, useState } from 'react';
import { ProductGrid, Suggestions } from '../../components/commerce';
import { AppScreen, EmptyState, ScreenHeader } from '../../components/ui';
import { useNavStore } from '../../navigation/useNavStore';
import {
  fetchProductsByIds,
  useCatalogStore,
} from '../../stores/useCatalogStore';
import { useShopper } from '../../stores/useShopperStore';
import { useTheme } from '../../theme/ThemeProvider';
import { Product } from '../../types/platform';
import { plural } from '../../utils/format';

export function WishlistScreen() {
  const { spacing } = useTheme();
  const openTab = useNavStore(s => s.openTab);
  const wishlist = useShopper(s => s.wishlist);
  const catalog = useCatalogStore(s => s.products);
  const loadCatalog = useCatalogStore(s => s.load);
  const [fetched, setFetched] = useState<Record<string, Product>>({});

  // The catalogue call returns only the newest products; older favourites come in one request.
  const missing = wishlist
    .filter(p => !fetched[p._id] && !catalog.some(c => c._id === p._id))
    .map(p => p._id)
    .join(',');

  useEffect(() => {
    if (!missing) return undefined;
    let active = true;
    fetchProductsByIds(missing.split(','))
      .then(found => {
        if (!active) return;
        setFetched(prev => {
          const next = { ...prev };
          found.forEach(product => {
            next[product._id] = product;
          });
          return next;
        });
      })
      // Withdrawn products keep their saved card; opening one explains it is gone.
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [missing]);

  const products = wishlist.map(
    saved =>
      catalog.find(c => c._id === saved._id) ?? fetched[saved._id] ?? saved,
  );

  return (
    <AppScreen
      scroll
      onRefresh={loadCatalog}
      header={
        <ScreenHeader
          title="Wishlist"
          subtitle={
            products.length > 0 ? plural(products.length, 'item') : undefined
          }
        />
      }
      contentContainerStyle={{ gap: spacing.md, paddingBottom: 88 }}
    >
      {products.length === 0 ? (
        <EmptyState
          icon={Heart}
          title="Save what you love"
          message="Tap the heart on any product and it will be kept here for you."
          actionLabel="Find something"
          onAction={() => openTab('shop')}
        />
      ) : (
        <ProductGrid products={products} />
      )}
      <Suggestions
        title={products.length > 0 ? 'You might also like' : 'Start with these'}
        excludeIds={wishlist.map(p => p._id)}
      />
    </AppScreen>
  );
}
