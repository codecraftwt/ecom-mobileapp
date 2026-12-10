import {
  Footprints,
  Gem,
  Glasses,
  Headphones,
  Laptop,
  type LucideIcon,
  Package,
  Shirt,
  ShoppingBag,
  Smartphone,
  Sofa,
  Sparkles,
  Watch,
} from 'lucide-react-native';
import React, { useEffect, useRef, useState } from 'react';
import { Animated, StyleProp, StyleSheet, View, ViewStyle } from 'react-native';
import { resolveMediaUrl } from '../../services/api';
import { useTheme } from '../../theme/ThemeProvider';
import { mix } from '../../utils/color';

const PLACEHOLDER_ICONS: Array<[RegExp, LucideIcon]> = [
  [/shoe|sneaker|boot|sandal|heel|slipper/i, Footprints],
  [/watch/i, Watch],
  [/shirt|dress|top|jacket|hoodie|jean|kurta|saree/i, Shirt],
  [/phone|mobile/i, Smartphone],
  [/laptop|macbook|notebook/i, Laptop],
  [/headphone|earbud|speaker|audio/i, Headphones],
  [/ring|necklace|earring|jewel/i, Gem],
  [/glasses/i, Glasses],
  [/lipstick|mascara|serum|cream|perfume|beauty/i, Sparkles],
  [/chair|sofa|table|bed/i, Sofa],
  [/bag|purse|wallet/i, ShoppingBag],
];

/** Product photo that fades in, with a drawn stand-in when it is missing or fails to load. */
export function ProductImage({
  uri,
  title,
  resizeMode = 'cover',
  iconSize = 40,
  style,
}: {
  uri?: string;
  title: string;
  resizeMode?: 'cover' | 'contain';
  iconSize?: number;
  style?: StyleProp<ViewStyle>;
}) {
  const { colors, tints } = useTheme();
  const [failed, setFailed] = useState(false);
  const opacity = useRef(new Animated.Value(0)).current;

  useEffect(() => setFailed(false), [uri]);

  const showPhoto = Boolean(uri) && !failed;
  const Icon = PLACEHOLDER_ICONS.find(([pattern]) => pattern.test(title))?.[1] ?? Package;

  return (
    <View
      style={[
        styles.frame,
        { backgroundColor: showPhoto ? tints.sunken : tints.primarySoft },
        style,
      ]}
    >
      {showPhoto ? (
        <Animated.Image
          source={{ uri: resolveMediaUrl(uri) }}
          resizeMode={resizeMode}
          accessibilityLabel={title}
          onLoad={() =>
            Animated.timing(opacity, { toValue: 1, duration: 220, useNativeDriver: true }).start()
          }
          onError={() => setFailed(true)}
          style={[StyleSheet.absoluteFill, { opacity }]}
        />
      ) : (
        <Icon
          size={iconSize}
          color={mix(tints.primarySoft, colors.primary, 0.55)}
          strokeWidth={1.2}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  frame: { overflow: 'hidden', alignItems: 'center', justifyContent: 'center' },
});
