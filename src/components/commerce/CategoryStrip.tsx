import React from 'react';
import { ScrollView, useWindowDimensions, View } from 'react-native';
import { useNavStore } from '../../navigation/useNavStore';
import { useTheme } from '../../theme/ThemeProvider';
import { Category, Product } from '../../types/platform';
import { mix } from '../../utils/color';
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
  const { colors, spacing } = useTheme();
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
                {
                  width: 68,
                  height: 68,
                  borderRadius: 24,
                  borderWidth: 2,
                  borderColor: colors.border,
                },
                photo ? { backgroundColor: colors.surface } : null,
              ]}
            />
            <AppText variant="caption" weight="600" align="center" numberOfLines={2}>
              {category.name}
            </AppText>
          </PressableScale>
        );
      })}
    </ScrollView>
  );
}

/** Four tiles to a row on soft panels, with the name underneath. */
export function CategoryGrid({
  categories,
  products,
}: {
  categories: Category[];
  products: Product[];
}) {
  const { colors, mode, radius, spacing } = useTheme();
  const push = useNavStore((s) => s.push);
  const { width } = useWindowDimensions();
  const columns = 4;
  const gap = spacing.sm + 2;
  const tile = Math.floor((width - spacing.lg * 2 - gap * (columns - 1)) / columns);
  const panel = mode === 'dark' ? mix(colors.surface, colors.text, 0.06) : '#EEF3F8';

  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', columnGap: gap, rowGap: spacing.lg }}>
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
            style={{ width: tile, gap: 6 }}
          >
            <View
              style={{
                width: tile,
                height: tile * 1.05,
                borderRadius: radius.lg,
                backgroundColor: panel,
                alignItems: 'center',
                justifyContent: 'flex-end',
                overflow: 'hidden',
              }}
            >
              <ProductImage
                uri={photo}
                title={category.name}
                iconSize={26}
                resizeMode="contain"
                style={{
                  width: tile * 0.82,
                  height: tile * 0.82,
                  marginBottom: tile * 0.06,
                  borderRadius: radius.md,
                  backgroundColor: 'transparent',
                }}
              />
            </View>
            <AppText
              weight="600"
              align="center"
              numberOfLines={2}
              style={{ fontSize: 11.5, lineHeight: 15 }}
            >
              {category.name}
            </AppText>
          </PressableScale>
        );
      })}
    </View>
  );
}
