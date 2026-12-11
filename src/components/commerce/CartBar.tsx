import { ChevronRight, ShoppingBag } from 'lucide-react-native';
import React, { useEffect, useRef } from 'react';
import { Animated, View } from 'react-native';
import { useNavStore } from '../../navigation/useNavStore';
import { selectCartCount, useCartStore } from '../../stores/useCartStore';
import { useTheme } from '../../theme/ThemeProvider';
import { formatMoney } from '../../utils/format';
import { AppText, PressableScale } from '../ui';

/** Floating bar above the tabs while the bag has items: count, total and a way in. */
export function CartBar() {
  const { colors, radius, spacing, shadows, store } = useTheme();
  const openTab = useNavStore((s) => s.openTab);
  const count = useCartStore(selectCartCount);
  const subtotal = useCartStore((s) => s.subtotal);
  const rise = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.spring(rise, {
      toValue: count > 0 ? 1 : 0,
      useNativeDriver: true,
      speed: 16,
      bounciness: 6,
    }).start();
  }, [count, rise]);

  if (count === 0) return null;

  return (
    <Animated.View
      style={{
        position: 'absolute',
        left: spacing.lg,
        right: spacing.lg,
        bottom: spacing.md,
        opacity: rise,
        transform: [{ translateY: rise.interpolate({ inputRange: [0, 1], outputRange: [24, 0] }) }],
      }}
    >
      <PressableScale
        onPress={() => openTab('bag')}
        scaleTo={0.98}
        accessibilityLabel={`View bag, ${count} items, ${formatMoney(subtotal, store)}`}
        style={[
          {
            flexDirection: 'row',
            alignItems: 'center',
            gap: spacing.md,
            height: 56,
            paddingLeft: spacing.sm,
            paddingRight: spacing.md,
            borderRadius: radius.md,
            backgroundColor: colors.primary,
          },
          shadows.md,
        ]}
      >
        <View
          style={{
            width: 40,
            height: 40,
            borderRadius: radius.sm,
            backgroundColor: 'rgba(255,255,255,0.18)',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <ShoppingBag size={20} color={colors.primaryForeground} strokeWidth={2} />
        </View>
        <View style={{ flex: 1 }}>
          <AppText weight="700" style={{ color: colors.primaryForeground, fontSize: 13 }}>
            {count} {count === 1 ? 'item' : 'items'}
          </AppText>
          <AppText style={{ color: colors.primaryForeground, opacity: 0.85, fontSize: 12 }}>
            {formatMoney(subtotal, store)}
          </AppText>
        </View>
        <AppText weight="700" style={{ color: colors.primaryForeground, fontSize: 14 }}>
          View cart
        </AppText>
        <ChevronRight size={18} color={colors.primaryForeground} strokeWidth={2.4} />
      </PressableScale>
    </Animated.View>
  );
}
