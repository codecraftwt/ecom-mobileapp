import { type LucideIcon } from 'lucide-react-native';
import React from 'react';
import { View } from 'react-native';
import { useTheme } from '../../theme/ThemeProvider';
import { AppText } from './AppText';

/** Section title with a short brand-yellow bar in front of it. */
export function SectionTitle({ children }: { children: string }) {
  const { colors, spacing } = useTheme();
  return (
    <View
      style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm }}
    >
      <View
        style={{
          width: 4,
          height: 18,
          borderRadius: 2,
          backgroundColor: colors.accent,
        }}
      />
      <AppText variant="h3" accessibilityRole="header">
        {children}
      </AppText>
    </View>
  );
}

/** Ink icon on a solid brand-yellow tile. */
export function IconTile({
  icon: Icon,
  size = 34,
}: {
  icon: LucideIcon;
  size?: number;
}) {
  const { colors, radius } = useTheme();
  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: radius.sm,
        backgroundColor: colors.accent,
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <Icon size={Math.round(size * 0.5)} color="#1A1A1A" strokeWidth={1.9} />
    </View>
  );
}
