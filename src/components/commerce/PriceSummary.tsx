import React from 'react';
import { View } from 'react-native';
import { useTheme } from '../../theme/ThemeProvider';
import { formatMoney } from '../../utils/format';
import { AppText } from '../ui';

export interface SummaryLine {
  label: string;
  amount?: number;
  /** Replaces the amount, e.g. "Free". */
  text?: string;
  tone?: 'text' | 'success';
}

export function PriceSummary({
  lines,
  totalLabel,
  total,
}: {
  lines: SummaryLine[];
  totalLabel: string;
  total: number;
}) {
  const { colors, store, spacing } = useTheme();

  return (
    <View style={{ gap: spacing.sm + 2 }}>
      {lines.map((line) => (
        <View key={line.label} style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
          <AppText variant="bodySm" tone="muted">
            {line.label}
          </AppText>
          <AppText variant="bodySm" tone={line.tone ?? 'text'}>
            {line.text ??
              `${(line.amount ?? 0) < 0 ? '−' : ''}${formatMoney(Math.abs(line.amount ?? 0), store)}`}
          </AppText>
        </View>
      ))}
      <View
        style={{
          flexDirection: 'row',
          justifyContent: 'space-between',
          alignItems: 'center',
          borderTopWidth: 1,
          borderTopColor: colors.border,
          paddingTop: spacing.md,
          marginTop: 2,
        }}
      >
        <AppText variant="h3">{totalLabel}</AppText>
        <AppText variant="h2">{formatMoney(total, store)}</AppText>
      </View>
    </View>
  );
}
