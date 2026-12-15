import { Minus, Plus } from 'lucide-react-native';
import React, { useEffect, useRef } from 'react';
import { ActivityIndicator, Animated, Pressable, View } from 'react-native';
import { useNavStore } from '../../navigation/useNavStore';
import { cartKey, useCartStore } from '../../stores/useCartStore';
import { toast } from '../../stores/useToastStore';
import { useTheme } from '../../theme/ThemeProvider';
import { Product } from '../../types/platform';
import { errorMessage } from '../../utils/errors';
import { activeVariants } from '../../utils/product';
import { AppText, Fill } from '../ui';

const HEIGHT = 34;

/**
 * Quick add from a product list: ADD turns into a quantity stepper once the item is in the bag.
 * Products with several in-stock options open their page to choose one.
 */
export function AddButton({ product }: { product: Product }) {
  const { colors, radius, mode } = useTheme();
  const push = useNavStore((s) => s.push);
  const setQuantity = useCartStore((s) => s.setQuantity);
  const pendingKey = useCartStore((s) => s.pendingKey);

  const inStock = activeVariants(product).filter((v) => v.stockQty > 0);
  const only = inStock.length === 1 ? inStock[0] : undefined;
  const line = useCartStore((s) =>
    only ? s.items.find((i) => i.productId === product._id && i.sku === only.sku) : undefined,
  );
  const busy = only ? pendingKey === cartKey(product._id, only.sku) : false;

  // A quick pop whenever ADD becomes a stepper or the count changes.
  const pop = useRef(new Animated.Value(1)).current;
  const quantity = line?.quantity ?? 0;
  const first = useRef(true);
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    pop.setValue(0.82);
    Animated.spring(pop, { toValue: 1, useNativeDriver: true, speed: 22, bounciness: 12 }).start();
  }, [quantity, pop]);

  if (inStock.length === 0) return null;

  async function change(quantity: number) {
    if (!only) return;
    try {
      await setQuantity(product._id, only.sku, Math.min(quantity, only.stockQty));
    } catch (err) {
      toast.error(errorMessage(err));
    }
  }

  const frame = {
    height: HEIGHT,
    minWidth: 76,
    borderRadius: radius.sm,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
  };

  if (line && only) {
    const atMax = line.quantity >= only.stockQty;
    return (
      <Animated.View
        style={[
          frame,
          { flexDirection: 'row', transform: [{ scale: pop }] },
        ]}
        accessibilityLabel={`${line.quantity} in bag`}
      >
        <Fill style={{ backgroundColor: colors.primary, borderRadius: radius.sm }} />
        <Pressable
          onPress={() => void change(line.quantity - 1)}
          disabled={busy}
          hitSlop={6}
          accessibilityRole="button"
          accessibilityLabel="Remove one"
          style={{ width: 26, height: HEIGHT, alignItems: 'center', justifyContent: 'center' }}
        >
          <Minus size={14} color={colors.primaryForeground} strokeWidth={3} />
        </Pressable>
        <View style={{ minWidth: 22, alignItems: 'center' }}>
          {busy ? (
            <ActivityIndicator size="small" color={colors.primaryForeground} />
          ) : (
            <AppText weight="700" style={{ color: colors.primaryForeground, fontSize: 13 }}>
              {line.quantity}
            </AppText>
          )}
        </View>
        <Pressable
          onPress={() => void change(line.quantity + 1)}
          disabled={busy || atMax}
          hitSlop={6}
          accessibilityRole="button"
          accessibilityLabel="Add one more"
          style={{
            width: 26,
            height: HEIGHT,
            alignItems: 'center',
            justifyContent: 'center',
            opacity: atMax ? 0.4 : 1,
          }}
        >
          <Plus size={14} color={colors.primaryForeground} strokeWidth={3} />
        </Pressable>
      </Animated.View>
    );
  }

  return (
    <Pressable
      onPress={() => (only ? void change(1) : push({ name: 'product', product }))}
      disabled={busy}
      hitSlop={6}
      accessibilityRole="button"
      accessibilityLabel={only ? `Add ${product.title} to bag` : `Choose options for ${product.title}`}
      style={({ pressed }) => [
        frame,
        {
          borderWidth: 1,
          borderColor: colors.primary,
          backgroundColor: mode === 'dark' ? 'transparent' : pressed ? '#F0F8F2' : '#F7FCF8',
        },
      ]}
    >
      {busy ? (
        <ActivityIndicator size="small" color={colors.primary} />
      ) : (
        <View style={{ alignItems: 'center' }}>
          <AppText weight="700" tone="primary" style={{ fontSize: 13, lineHeight: 16 }}>
            ADD
          </AppText>
          {!only ? (
            <AppText tone="muted" style={{ fontSize: 9, lineHeight: 11 }}>
              {inStock.length} options
            </AppText>
          ) : null}
        </View>
      )}
    </Pressable>
  );
}
