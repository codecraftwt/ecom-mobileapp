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
import {
  Animated,
  Dimensions,
  PixelRatio,
  StyleProp,
  StyleSheet,
  View,
  ViewStyle,
} from 'react-native';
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

// Products without a photo each get their own colour, so a bare catalogue still looks lively.
const PLACEHOLDER_HUES = [
  '#7A3FC4',
  '#0F8A80',
  '#D2601A',
  '#2F6FD0',
  '#C92A6B',
];

function placeholderHue(title: string): string {
  let sum = 0;
  for (let i = 0; i < title.length; i += 1) sum += title.charCodeAt(i);
  return PLACEHOLDER_HUES[sum % PLACEHOLDER_HUES.length];
}

/** Pixels the photo is drawn at, from its size on screen; full screen width when unknown. */
function drawnPixels(style: StyleProp<ViewStyle>): number {
  const { width, height } = StyleSheet.flatten(style) ?? {};
  const sides = [width, height].filter(
    (v): v is number => typeof v === 'number',
  );
  const points =
    sides.length > 0 ? Math.max(...sides) : Dimensions.get('window').width;
  return PixelRatio.getPixelSizeForLayoutSize(points);
}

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
  const { colors, mode, tints } = useTheme();
  const [failed, setFailed] = useState(false);
  const opacity = useRef(new Animated.Value(0)).current;

  useEffect(() => setFailed(false), [uri]);

  const hue = placeholderHue(title);
  const placeholder = mix(colors.surface, hue, 0.22);
  const showPhoto = Boolean(uri) && !failed;
  const Icon =
    PLACEHOLDER_ICONS.find(([pattern]) => pattern.test(title))?.[1] ?? Package;

  return (
    <View
      style={[
        styles.frame,
        { backgroundColor: showPhoto ? tints.sunken : placeholder },
        style,
      ]}
    >
      {showPhoto ? (
        <Animated.Image
          source={{ uri: resolveMediaUrl(uri, drawnPixels(style)) }}
          resizeMode={resizeMode}
          // Decode at the drawn size, not the file's, to keep memory and scrolling light.
          resizeMethod="resize"
          // The fade below is ours; Android's own would play on top of it.
          fadeDuration={0}
          accessibilityLabel={title}
          onLoad={() =>
            Animated.timing(opacity, {
              toValue: 1,
              duration: 220,
              useNativeDriver: true,
            }).start()
          }
          onError={() => setFailed(true)}
          style={[StyleSheet.absoluteFill, { opacity }]}
        />
      ) : (
        <Icon
          size={iconSize}
          color={mix(hue, '#FFFFFF', mode === 'dark' ? 0.4 : 0)}
          strokeWidth={1.4}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  frame: { overflow: 'hidden', alignItems: 'center', justifyContent: 'center' },
});
