import React from 'react';
import { ScrollView } from 'react-native';
import { useNavStore } from '../../navigation/useNavStore';
import { useTheme } from '../../theme/ThemeProvider';
import { Category, Product } from '../../types/platform';
import { galleryImages } from '../../utils/product';
import { AppText, PressableScale } from '../ui';
import { ProductImage } from './ProductImage';

/** Category shortcuts; a category without artwork borrows a photo from one of its products. */
export function CategoryStrip({
  categories,
  products,
}: {
  categories: Category[];
  products: Product[];
}) {
  const { colors, radius, spacing } = useTheme();
  const push = useNavStore((s) => s.push);

  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={{ paddingHorizontal: spacing.lg, gap: spacing.md }}
    >
      {categories.map((category) => {
        const sample = products.find((p) => p.categories?.some((c) => c._id === category._id));
        const photo = category.imageUrl || (sample && galleryImages(sample)[0]);
        return (
          <PressableScale
            key={category._id}
            onPress={() =>
              push({ name: 'listing', title: category.name, categoryId: category._id })
            }
            accessibilityLabel={category.name}
            style={{ width: 76, alignItems: 'center', gap: spacing.sm }}
          >
            <ProductImage
              uri={photo}
              title={category.name}
              iconSize={28}
              style={[
                { width: 72, height: 72, borderRadius: radius.full },
                photo ? { backgroundColor: colors.surface } : null,
              ]}
            />
            <AppText variant="caption" align="center" numberOfLines={2}>
              {category.name}
            </AppText>
          </PressableScale>
        );
      })}
    </ScrollView>
  );
}
