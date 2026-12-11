import { Search } from 'lucide-react-native';
import React from 'react';
import { useNavStore } from '../../navigation/useNavStore';
import { useTheme } from '../../theme/ThemeProvider';
import { AppText, PressableScale } from '../ui';

/** Looks like a search field and opens the search screen. */
export function SearchBarButton() {
  const { colors, spacing, radius, mode } = useTheme();
  const push = useNavStore((s) => s.push);
  return (
    <PressableScale
      onPress={() => push({ name: 'search' })}
      scaleTo={0.985}
      accessibilityRole="search"
      accessibilityLabel="Search products"
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacing.md,
        height: 48,
        borderWidth: 1,
        borderColor: mode === 'dark' ? colors.border : 'rgba(0,0,0,0.08)',
        paddingHorizontal: spacing.lg,
        borderRadius: radius.md,
        backgroundColor: colors.surface,
      }}
    >
      <Search size={19} color={colors.text} strokeWidth={2.2} />
      <AppText tone="muted">Search for products</AppText>
    </PressableScale>
  );
}
