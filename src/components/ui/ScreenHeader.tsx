import { ArrowLeft } from 'lucide-react-native';
import React from 'react';
import { View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../../theme/ThemeProvider';
import { AppText } from './AppText';
import { GradientView } from './GradientView';
import { IconButton } from './IconButton';

/** Brand-coloured title bar. Anything placed in `right` must be light to show on it. */
export function ScreenHeader({
  title,
  subtitle,
  onBack,
  right,
  children,
}: {
  title: string;
  subtitle?: string;
  onBack?: () => void;
  right?: React.ReactNode;
  /** Extra row under the title, e.g. a search bar. */
  children?: React.ReactNode;
}) {
  const { tints, spacing } = useTheme();
  const insets = useSafeAreaInsets();

  return (
    <GradientView
      from={tints.heroFrom}
      to={tints.heroTo}
      style={{
        paddingTop: insets.top + spacing.xs,
        paddingBottom: children ? spacing.lg : spacing.sm,
        borderBottomLeftRadius: 24,
        borderBottomRightRadius: 24,
      }}
    >
      <View
        style={{
          minHeight: 56,
          flexDirection: 'row',
          alignItems: 'center',
          gap: spacing.xs,
          paddingLeft: onBack ? spacing.xs : spacing.lg,
          paddingRight: spacing.md,
        }}
      >
        {onBack ? (
          <IconButton icon={ArrowLeft} label="Go back" color="#FFFFFF" onPress={onBack} />
        ) : null}
        <View style={{ flex: 1 }}>
          <AppText
            variant="h2"
            numberOfLines={1}
            accessibilityRole="header"
            style={{ color: '#FFFFFF' }}
          >
            {title}
          </AppText>
          {subtitle ? (
            <AppText
              variant="caption"
              numberOfLines={1}
              style={{ color: 'rgba(255,255,255,0.86)' }}
            >
              {subtitle}
            </AppText>
          ) : null}
        </View>
        {right}
      </View>
      {children ? (
        <View style={{ paddingHorizontal: spacing.lg, paddingTop: spacing.sm }}>{children}</View>
      ) : null}
    </GradientView>
  );
}
