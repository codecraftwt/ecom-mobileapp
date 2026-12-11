import React, { useEffect, useRef } from 'react';
import { ActivityIndicator, Animated, Easing, StatusBar, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AppText, BrandMark, GradientView } from '../components/ui';
import { useTheme } from '../theme/ThemeProvider';

export function SplashScreen() {
  const { colors, store, tints, spacing, mode } = useTheme();
  const insets = useSafeAreaInsets();
  const enter = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.timing(enter, {
      toValue: 1,
      duration: 520,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start();
  }, [enter]);

  return (
    <GradientView
      vertical
      from={tints.headerTop}
      to={tints.headerBottom}
      style={{
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
        paddingHorizontal: spacing.xl,
      }}
    >
      <StatusBar barStyle={mode === 'dark' ? 'light-content' : 'dark-content'} />
      <Animated.View
        style={{
          alignItems: 'center',
          opacity: enter,
          transform: [
            { translateY: enter.interpolate({ inputRange: [0, 1], outputRange: [16, 0] }) },
          ],
        }}
      >
        <View style={{ padding: 6, borderRadius: 30, backgroundColor: colors.surface }}>
          <BrandMark size={84} />
        </View>
        <AppText
          variant="editorial"
          align="center"
          style={{ marginTop: spacing.xl }}
        >
          {store?.name || 'Store'}
        </AppText>
        {store?.tagline ? (
          <AppText align="center" tone="muted" style={{ marginTop: spacing.xs }}>
            {store.tagline}
          </AppText>
        ) : null}
      </Animated.View>
      <ActivityIndicator
        color={colors.text}
        accessibilityLabel="Loading"
        style={{ position: 'absolute', bottom: insets.bottom + spacing.xxl }}
      />
    </GradientView>
  );
}
