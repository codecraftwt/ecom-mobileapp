import { ArrowLeft } from 'lucide-react-native';
import React from 'react';
import { View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';
import { useTheme } from '../../theme/ThemeProvider';
import { AppText } from './AppText';
import { IconButton } from './IconButton';

/** Soft brand-yellow fade from the top of a title bar, like the product page. Fills its parent. */
export function HeaderFade() {
  const { colors, mode } = useTheme();
  return (
    <Svg
      pointerEvents="none"
      style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }}
    >
      <Defs>
        <LinearGradient id="headerFade" x1="0" y1="0" x2="0" y2="1">
          <Stop
            offset="0"
            stopColor={colors.accent}
            stopOpacity={mode === 'dark' ? 0.22 : 0.55}
          />
          <Stop
            offset="1"
            stopColor={colors.accent}
            stopOpacity={mode === 'dark' ? 0.06 : 0.14}
          />
        </LinearGradient>
      </Defs>
      <Rect width="100%" height="100%" fill="url(#headerFade)" />
    </Svg>
  );
}

/** Clean light title bar that sits on the page. */
export function ScreenHeader({
  title,
  subtitle,
  onBack,
  right,
  tinted = true,
  children,
}: {
  title: string;
  subtitle?: string;
  onBack?: () => void;
  right?: React.ReactNode;
  /** Soft brand-yellow fade from the top, like the product page. */
  tinted?: boolean;
  /** Extra row under the title, e.g. a search bar. */
  children?: React.ReactNode;
}) {
  const { colors, tints, spacing } = useTheme();
  const insets = useSafeAreaInsets();

  return (
    <View
      style={{
        backgroundColor: colors.surface,
        paddingTop: insets.top + spacing.xs,
        paddingBottom: children ? spacing.md : spacing.xs,
        borderBottomWidth: 1,
        borderBottomColor: colors.border,
      }}
    >
      {tinted ? <HeaderFade /> : null}
      <View
        style={{
          minHeight: 56,
          flexDirection: 'row',
          alignItems: 'center',
          gap: spacing.md,
          paddingLeft: onBack ? spacing.md : spacing.lg,
          paddingRight: spacing.md,
        }}
      >
        {onBack ? (
          <IconButton
            icon={ArrowLeft}
            label="Go back"
            size={20}
            onPress={onBack}
            style={{
              width: 40,
              height: 40,
              backgroundColor: tinted ? colors.surface : tints.sunken,
            }}
          />
        ) : null}
        <View style={{ flex: 1 }}>
          <AppText variant="h2" numberOfLines={1} accessibilityRole="header">
            {title}
          </AppText>
          {subtitle ? (
            <AppText variant="caption" tone="muted" numberOfLines={1}>
              {subtitle}
            </AppText>
          ) : null}
        </View>
        {right}
      </View>
      {children ? (
        <View style={{ paddingHorizontal: spacing.lg, paddingTop: spacing.xs }}>
          {children}
        </View>
      ) : null}
    </View>
  );
}
