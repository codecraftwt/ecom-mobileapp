import { Check } from 'lucide-react-native';
import React, { useEffect, useRef } from 'react';
import { Animated, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AppButton, AppCard, AppScreen, AppText, Fill } from '../../components/ui';
import { useNavStore } from '../../navigation/useNavStore';
import { useTheme } from '../../theme/ThemeProvider';
import { Order } from '../../types/platform';
import { formatMoney } from '../../utils/format';
import { PAYMENT_LABEL } from '../../utils/orderStatus';

export function OrderSuccessScreen({ order }: { order: Order }) {
  const { colors, tints, store, spacing, radius } = useTheme();
  const insets = useSafeAreaInsets();
  const push = useNavStore((s) => s.push);
  const openTab = useNavStore((s) => s.openTab);
  const tick = useRef(new Animated.Value(0)).current;
  const ring = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    // Starts as the screen finishes sliding in.
    Animated.sequence([
      Animated.delay(260),
      Animated.parallel([
        Animated.spring(tick, { toValue: 1, useNativeDriver: true, speed: 9, bounciness: 14 }),
        Animated.timing(ring, { toValue: 1, duration: 800, useNativeDriver: true }),
      ]),
    ]).start();
  }, [tick, ring]);

  const { shippingAddress: to, pricing, payment } = order;
  const rows: Array<[string, string]> = [
    ['Order number', order.orderNumber],
    ['Delivering to', `${to.name}, ${to.city}`],
    ...(payment ? [['Payment', PAYMENT_LABEL[payment.method]] as [string, string]] : []),
    ...(pricing.discountTotal
      ? [['Promo discount', `−${formatMoney(pricing.discountTotal, store)}`] as [string, string]]
      : []),
    ['Total', formatMoney(pricing.grandTotal, store)],
  ];

  return (
    <AppScreen
      scroll
      contentContainerStyle={{
        justifyContent: 'center',
        paddingTop: insets.top + spacing.xl,
        paddingBottom: insets.bottom + spacing.xl,
        gap: spacing.xl,
      }}
    >
      <View style={{ alignItems: 'center' }}>
        <View
          style={{
            width: 128,
            height: 128,
            alignItems: 'center',
            justifyContent: 'center',
            marginBottom: spacing.lg,
          }}
        >
          <Animated.View
            style={{
              position: 'absolute',
              width: 128,
              height: 128,
              opacity: ring,
              transform: [
                { scale: ring.interpolate({ inputRange: [0, 1], outputRange: [0.6, 1] }) },
              ],
            }}
          >
            <Fill style={{ borderRadius: radius.full, backgroundColor: tints.successSoft }} />
          </Animated.View>
          <Animated.View
            style={{
              width: 84,
              height: 84,
              alignItems: 'center',
              justifyContent: 'center',
              transform: [{ scale: tick }],
            }}
          >
            <Fill style={{ borderRadius: radius.full, backgroundColor: colors.success }} />
            <Check size={42} color={colors.surface} strokeWidth={2.6} />
          </Animated.View>
        </View>
        <AppText variant="display" align="center" accessibilityRole="header">
          Order placed
        </AppText>
        <AppText tone="muted" align="center" style={{ marginTop: spacing.sm, maxWidth: 300 }}>
          Thank you. We'll keep you posted as it makes its way to you.
        </AppText>
      </View>

      <AppCard style={{ gap: spacing.md }}>
        {rows.map(([label, value]) => (
          <View
            key={label}
            style={{ flexDirection: 'row', justifyContent: 'space-between', gap: spacing.lg }}
          >
            <AppText variant="bodySm" tone="muted">
              {label}
            </AppText>
            <AppText variant="bodySm" weight="600" align="right" style={{ flexShrink: 1 }}>
              {value}
            </AppText>
          </View>
        ))}
      </AppCard>

      <View style={{ gap: spacing.md }}>
        <AppButton
          label="Track order"
          size="lg"
          fullWidth
          onPress={() => push({ name: 'orderDetail', order })}
        />
        <AppButton
          label="Continue shopping"
          size="lg"
          variant="outline"
          fullWidth
          onPress={() => openTab('home')}
        />
      </View>
    </AppScreen>
  );
}
