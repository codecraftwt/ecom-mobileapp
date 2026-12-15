import { CircleAlert, CircleCheck, Info } from 'lucide-react-native';
import React, { useEffect, useRef } from 'react';
import { AccessibilityInfo, Animated, Pressable } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useToastStore } from '../../stores/useToastStore';
import { useTheme } from '../../theme/ThemeProvider';
import { AppText } from './AppText';
import { Fill } from './Fill';

const ICONS = { success: CircleCheck, error: CircleAlert, info: Info };

/** Short confirmations, shown above the tab bar and sticky purchase bars. */
export function ToastHost() {
  const { colors, tints, radius, spacing, shadows } = useTheme();
  const insets = useSafeAreaInsets();
  const current = useToastStore((s) => s.current);
  const hide = useToastStore((s) => s.hide);
  const progress = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (!current) return undefined;
    AccessibilityInfo.announceForAccessibility(current.message);
    progress.setValue(0);
    Animated.spring(progress, {
      toValue: 1,
      useNativeDriver: true,
      speed: 18,
      bounciness: 6,
    }).start();
    const visibleFor = current.tone === 'error' || current.onAction ? 4200 : 2600;
    const timer = setTimeout(() => {
      Animated.timing(progress, { toValue: 0, duration: 180, useNativeDriver: true }).start(() =>
        hide(current.id),
      );
    }, visibleFor);
    return () => clearTimeout(timer);
  }, [current, hide, progress]);

  if (!current) return null;
  const Icon = ICONS[current.tone];
  const fg = current.tone === 'error' ? tints.onError : tints.onSecondary;

  return (
    <Animated.View
      style={[
        {
          position: 'absolute',
          left: spacing.lg,
          right: spacing.lg,
          bottom: insets.bottom + 88,
          flexDirection: 'row',
          alignItems: 'center',
          gap: spacing.md,
          paddingHorizontal: spacing.lg,
          minHeight: 52,
          opacity: progress,
          transform: [
            { translateY: progress.interpolate({ inputRange: [0, 1], outputRange: [24, 0] }) },
          ],
        },
      ]}
    >
      <Fill
        style={[
          {
            borderRadius: radius.md,
            backgroundColor: current.tone === 'error' ? colors.error : colors.secondary,
          },
          shadows.md,
        ]}
      />
      <Icon size={20} color={fg} />
      <AppText
        variant="bodySm"
        weight="600"
        style={{ flex: 1, color: fg, paddingVertical: spacing.md }}
      >
        {current.message}
      </AppText>
      {current.actionLabel ? (
        <Pressable
          hitSlop={14}
          accessibilityRole="button"
          onPress={() => {
            current.onAction?.();
            hide(current.id);
          }}
        >
          <AppText
            variant="bodySm"
            weight="700"
            style={{ color: fg, textDecorationLine: 'underline' }}
          >
            {current.actionLabel}
          </AppText>
        </Pressable>
      ) : null}
    </Animated.View>
  );
}
