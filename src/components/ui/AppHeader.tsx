import { Moon, Sun } from 'lucide-react-native';
import React from 'react';
import { View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../../theme/ThemeProvider';
import { HeaderFade } from './ScreenHeader';
import { AppText } from './AppText';
import { BrandMark } from './BrandMark';
import { IconButton } from './IconButton';

export function AppHeader({
  subtitle,
  onToggleTheme,
}: {
  subtitle?: string;
  onToggleTheme?: () => void;
}) {
  const { colors, store, mode, spacing } = useTheme();
  const insets = useSafeAreaInsets();

  return (
    <View
      style={{
        backgroundColor: colors.surface,
        borderBottomWidth: 1,
        borderBottomColor: colors.border,
        paddingTop: insets.top + spacing.sm,
        paddingBottom: spacing.sm,
        paddingLeft: spacing.lg,
        paddingRight: spacing.xs,
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacing.md,
      }}
    >
      <HeaderFade />
      <BrandMark size={38} />
      <View style={{ flex: 1 }}>
        <AppText variant="h3" numberOfLines={1}>
          {store?.name || 'Store'}
        </AppText>
        {subtitle ? (
          <AppText variant="caption" tone="muted" numberOfLines={1}>
            {subtitle}
          </AppText>
        ) : null}
      </View>
      {onToggleTheme ? (
        <IconButton
          icon={mode === 'light' ? Moon : Sun}
          label={mode === 'light' ? 'Switch to dark mode' : 'Switch to light mode'}
          onPress={onToggleTheme}
          size={20}
        />
      ) : null}
    </View>
  );
}
