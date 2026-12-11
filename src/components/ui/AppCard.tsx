import React from 'react';
import { StyleProp, View, ViewStyle } from 'react-native';
import { useTheme } from '../../theme/ThemeProvider';

interface AppCardProps {
  children: React.ReactNode;
  padded?: boolean;
  elevated?: boolean;
  style?: StyleProp<ViewStyle>;
}

export function AppCard({
  children,
  padded = true,
  elevated = false,
  style,
}: AppCardProps) {
  const { colors, radius, spacing, shadows, mode } = useTheme();

  return (
    <View
      style={[
        {
          backgroundColor: colors.surface,
          borderRadius: radius.lg,
          // A hairline, like the product cards, keeps white cards crisp on the page.
          borderWidth: 1,
          borderColor: mode === 'dark' ? colors.border : 'rgba(0,0,0,0.06)',
          padding: padded ? spacing.lg : 0,
        },
        elevated ? shadows.sm : null,
        style,
      ]}
    >
      {children}
    </View>
  );
}
