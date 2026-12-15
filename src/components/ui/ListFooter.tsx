import React from 'react';
import { ActivityIndicator, Pressable, View } from 'react-native';
import { useTheme } from '../../theme/ThemeProvider';
import { AppText } from './AppText';

/** Bottom of a list that loads as it scrolls: a spinner while the next page comes, or a retry. */
export function ListFooter({
  loading,
  failed,
  onRetry,
  children,
}: {
  loading: boolean;
  failed: boolean;
  onRetry: () => void;
  /** Shown once everything has loaded. */
  children?: React.ReactNode;
}) {
  const { colors, spacing } = useTheme();
  if (loading) {
    return (
      <View style={{ paddingVertical: spacing.lg, alignItems: 'center' }}>
        <ActivityIndicator
          color={colors.textMuted}
          accessibilityLabel="Loading more"
        />
      </View>
    );
  }
  if (failed) {
    return (
      <Pressable
        onPress={onRetry}
        accessibilityRole="button"
        style={{ paddingVertical: spacing.lg, alignItems: 'center' }}
      >
        <AppText variant="bodySm" tone="muted">
          Couldn't load more.{' '}
          <AppText variant="bodySm" weight="600" tone="primary">
            Try again
          </AppText>
        </AppText>
      </Pressable>
    );
  }
  return <>{children ?? null}</>;
}
