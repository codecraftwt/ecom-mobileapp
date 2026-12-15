import React, { useEffect, useRef } from 'react';
import { Animated } from 'react-native';
import { useTheme } from '../../theme/ThemeProvider';
import { AppText } from './AppText';
import { Fill } from './Fill';

/** Counter pinned to an icon's corner. Pops when the number changes. */
export function CountBadge({ count }: { count: number }) {
  const { colors, tints, radius } = useTheme();
  const scale = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    if (count === 0) return;
    scale.setValue(0.6);
    Animated.spring(scale, { toValue: 1, useNativeDriver: true, speed: 16, bounciness: 14 }).start();
  }, [count, scale]);

  if (count <= 0) return null;

  return (
    <Animated.View
      style={{
        position: 'absolute',
        top: -6,
        right: -9,
        minWidth: 18,
        height: 18,
        paddingHorizontal: 4,
        alignItems: 'center',
        justifyContent: 'center',
        transform: [{ scale }],
      }}
    >
      <Fill
        style={{
          borderRadius: radius.full,
          backgroundColor: colors.accent,
          borderWidth: 1.5,
          borderColor: colors.surface,
        }}
      />
      <AppText
        weight="700"
        maxFontSizeMultiplier={1}
        style={{ fontSize: 10, lineHeight: 13, color: tints.onAccent }}
      >
        {count > 99 ? '99+' : count}
      </AppText>
    </Animated.View>
  );
}
