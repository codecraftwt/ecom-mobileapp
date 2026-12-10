import React, { useMemo } from 'react';
import { View } from 'react-native';
import { useCatalogStore } from '../../stores/useCatalogStore';
import { useTheme } from '../../theme/ThemeProvider';
import { summarize } from '../../utils/product';
import { SectionHeader } from '../ui';
import { ProductRail } from './ProductCard';

/** Shelf of in-stock products the shopper has not already picked. Hidden when there are none. */
export function Suggestions({ title, excludeIds = [] }: { title: string; excludeIds?: string[] }) {
  const { spacing } = useTheme();
  const products = useCatalogStore((s) => s.products);
  const excluded = excludeIds.join(',');

  const picks = useMemo(() => {
    const skip = new Set(excluded.split(','));
    return products.filter((p) => !skip.has(p._id) && summarize(p).stock > 0).slice(0, 8);
  }, [products, excluded]);

  if (picks.length === 0) return null;

  return (
    <View style={{ gap: spacing.md, marginTop: spacing.md }}>
      <SectionHeader title={title} />
      {/* The shelf runs to the screen edges, past the page padding. */}
      <View style={{ marginHorizontal: -spacing.lg }}>
        <ProductRail products={picks} />
      </View>
    </View>
  );
}
