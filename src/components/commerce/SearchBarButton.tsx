import { Search } from 'lucide-react-native';
import React from 'react';
import { useNavStore } from '../../navigation/useNavStore';
import { useTheme } from '../../theme/ThemeProvider';
import { AppText, PressableScale } from '../ui';

/** Looks like a search field and opens the search screen. Made to sit on the brand gradient. */
export function SearchBarButton() {
  const { tints, spacing, radius } = useTheme();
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
        height: 50,
        paddingHorizontal: spacing.lg,
        borderRadius: radius.lg,
        backgroundColor: '#FFFFFF',
      }}
    >
      <Search size={20} color={tints.heroTo} strokeWidth={2} />
      <AppText style={{ color: '#6B6273' }}>Search for products</AppText>
    </PressableScale>
  );
}
