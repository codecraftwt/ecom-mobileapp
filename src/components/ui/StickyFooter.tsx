import React from 'react';
import { View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../../theme/ThemeProvider';

export function StickyFooter({
  children,
  insetBottom = true,
}: {
  children: React.ReactNode;
  /** Off when a tab bar below already clears the home indicator. */
  insetBottom?: boolean;
}) {
  const { colors, spacing, mode } = useTheme();
  const insets = useSafeAreaInsets();

  return (
    <View
      style={{
        backgroundColor: colors.surface,
        borderTopLeftRadius: 24,
        borderTopRightRadius: 24,
        borderTopWidth: mode === 'dark' ? 1 : 0,
        borderTopColor: colors.border,
        shadowColor: '#1A1A1A',
        shadowOffset: { width: 0, height: -6 },
        shadowOpacity: 0.08,
        shadowRadius: 18,
        elevation: 12,
        paddingHorizontal: spacing.lg,
        paddingTop: spacing.md,
        paddingBottom: spacing.md + (insetBottom ? insets.bottom : 0),
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacing.md,
      }}
    >
      {children}
    </View>
  );
}
