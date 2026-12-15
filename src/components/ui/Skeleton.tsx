import React, { useEffect, useRef } from 'react';
import { Animated, DimensionValue, StyleProp, View, ViewStyle } from 'react-native';
import { Fill } from './Fill';
import { useTheme } from '../../theme/ThemeProvider';

export function Skeleton({
  width = '100%',
  height = 14,
  round = false,
  style,
}: {
  width?: DimensionValue;
  height?: DimensionValue;
  round?: boolean;
  style?: StyleProp<ViewStyle>;
}) {
  const { tints, radius } = useTheme();
  const opacity = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    const pulse = Animated.loop(
      Animated.sequence([
        Animated.timing(opacity, { toValue: 0.45, duration: 700, useNativeDriver: true }),
        Animated.timing(opacity, { toValue: 1, duration: 700, useNativeDriver: true }),
      ]),
    );
    pulse.start();
    return () => pulse.stop();
  }, [opacity]);

  return (
    <Animated.View
      style={[
        {
          width,
          height,
          borderRadius: round ? radius.full : radius.sm,
          overflow: 'hidden',
          opacity,
        },
        style,
      ]}
    >
      <Fill style={{ backgroundColor: tints.skeleton }} />
    </Animated.View>
  );
}

/** Placeholder for list screens: thumbnail and lines of text per row. */
export function SkeletonList({ rows = 4 }: { rows?: number }) {
  const { colors, radius, spacing } = useTheme();
  return (
    <View accessibilityLabel="Loading" style={{ gap: spacing.md }}>
      {Array.from({ length: rows }, (_, i) => (
        <View
          key={i}
          style={{
            flexDirection: 'row',
            gap: spacing.md,
            padding: spacing.lg,
            backgroundColor: colors.surface,
            borderRadius: radius.lg,
          }}
        >
          <Skeleton width={64} height={76} />
          <View style={{ flex: 1, gap: spacing.sm, justifyContent: 'center' }}>
            <Skeleton width="75%" height={15} />
            <Skeleton width="45%" />
            <Skeleton width="30%" />
          </View>
        </View>
      ))}
    </View>
  );
}
