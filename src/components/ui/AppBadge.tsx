import React from 'react';
import { View } from 'react-native';
import { useTheme } from '../../theme/ThemeProvider';
import { AppText } from './AppText';

export type BadgeTone = 'primary' | 'success' | 'warning' | 'error' | 'neutral';

export function AppBadge({ label, tone = 'neutral' }: { label: string; tone?: BadgeTone }) {
  const { colors, tints, radius, spacing } = useTheme();

  const look: Record<BadgeTone, { fg: string; bg: string }> = {
    // Brand highlight: ink on pale yellow, so it never reads as "success".
    primary: { fg: colors.text, bg: tints.cream },
    success: { fg: colors.success, bg: tints.successSoft },
    warning: { fg: colors.warning, bg: tints.warningSoft },
    error: { fg: colors.error, bg: tints.errorSoft },
    neutral: { fg: colors.textMuted, bg: tints.sunken },
  };

  return (
    <View
      style={{
        alignSelf: 'flex-start',
        backgroundColor: look[tone].bg,
        borderRadius: radius.sm,
        paddingHorizontal: spacing.sm,
        paddingVertical: 3,
      }}
    >
      <AppText variant="caption" weight="600" style={{ color: look[tone].fg }}>
        {label}
      </AppText>
    </View>
  );
}
