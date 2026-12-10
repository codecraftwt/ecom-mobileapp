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
  const { colors, spacing } = useTheme();
  const insets = useSafeAreaInsets();

  return (
    <View
      style={{
        backgroundColor: colors.surface,
        borderTopWidth: 1,
        borderTopColor: colors.border,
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
