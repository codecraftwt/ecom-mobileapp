import { CloudOff, Inbox, type LucideIcon } from 'lucide-react-native';
import React from 'react';
import { View } from 'react-native';
import { useTheme } from '../../theme/ThemeProvider';
import { AppButton } from './AppButton';
import { AppText } from './AppText';

export function EmptyState({
  icon: Icon = Inbox,
  title,
  message,
  actionLabel,
  onAction,
}: {
  icon?: LucideIcon;
  title: string;
  message: string;
  actionLabel?: string;
  onAction?: () => void;
}) {
  const { colors, tints, spacing, radius } = useTheme();

  return (
    <View
      style={{
        alignItems: 'center',
        justifyContent: 'center',
        paddingVertical: spacing.xxl,
        paddingHorizontal: spacing.xl,
      }}
    >
      <View
        style={{
          width: 132,
          height: 132,
          borderRadius: radius.full,
          backgroundColor: tints.cream,
          alignItems: 'center',
          justifyContent: 'center',
          marginBottom: spacing.xl,
        }}
      >
        <View
          style={{
            width: 92,
            height: 92,
            borderRadius: radius.full,
            backgroundColor: colors.accent,
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <Icon size={40} color="#1A1A1A" strokeWidth={1.7} />
        </View>
      </View>
      <AppText variant="h2" align="center" accessibilityRole="header">
        {title}
      </AppText>
      <AppText
        tone="muted"
        align="center"
        style={{ marginTop: spacing.sm, marginBottom: spacing.xl, maxWidth: 300 }}
      >
        {message}
      </AppText>
      {actionLabel && onAction ? (
        <AppButton label={actionLabel} onPress={onAction} style={{ minWidth: 180 }} />
      ) : null}
    </View>
  );
}

export function ErrorState({ onRetry }: { onRetry: () => void }) {
  return (
    <EmptyState
      icon={CloudOff}
      title="We couldn't load this"
      message="Check your connection and try again."
      actionLabel="Try again"
      onAction={onRetry}
    />
  );
}
