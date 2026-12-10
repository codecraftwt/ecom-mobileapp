import { Heart } from 'lucide-react-native';
import React, { useRef } from 'react';
import { Animated, Pressable, StyleProp, ViewStyle } from 'react-native';
import { useNavStore } from '../../navigation/useNavStore';
import { useShopper, useShopperStore } from '../../stores/useShopperStore';
import { toast } from '../../stores/useToastStore';
import { useTheme } from '../../theme/ThemeProvider';
import { Product } from '../../types/platform';

export function WishlistButton({
  product,
  size = 34,
  style,
}: {
  product: Product;
  size?: number;
  style?: StyleProp<ViewStyle>;
}) {
  const { colors, radius } = useTheme();
  const saved = useShopper((s) => s.wishlist.some((p) => p._id === product._id));
  const toggle = useShopperStore((s) => s.toggleWishlist);
  const scale = useRef(new Animated.Value(1)).current;

  function handlePress() {
    const added = toggle(product);
    scale.setValue(0.7);
    Animated.spring(scale, { toValue: 1, useNativeDriver: true, speed: 14, bounciness: 18 }).start();
    if (added) {
      toast.success('Saved to your wishlist', {
        label: 'View',
        onPress: () => useNavStore.getState().openTab('wishlist'),
      });
    }
  }

  return (
    <Pressable
      onPress={handlePress}
      hitSlop={8}
      accessibilityRole="button"
      accessibilityLabel={
        saved ? `Remove ${product.title} from wishlist` : `Save ${product.title} to wishlist`
      }
      accessibilityState={{ selected: saved }}
      style={[
        {
          width: size,
          height: size,
          borderRadius: radius.full,
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: colors.surface,
        },
        style,
      ]}
    >
      <Animated.View style={{ transform: [{ scale }] }}>
        <Heart
          size={size * 0.5}
          color={saved ? colors.primary : colors.text}
          fill={saved ? colors.primary : 'transparent'}
          strokeWidth={1.9}
        />
      </Animated.View>
    </Pressable>
  );
}
