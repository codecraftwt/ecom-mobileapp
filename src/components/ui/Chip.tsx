import { X } from 'lucide-react-native';
import React from 'react';
import { useTheme } from '../../theme/ThemeProvider';
import { AppText } from './AppText';
import { PressableScale } from './PressableScale';

export function Chip({
  label,
  selected = false,
  disabled = false,
  onPress,
  onRemove,
}: {
  label: string;
  selected?: boolean;
  disabled?: boolean;
  onPress?: () => void;
  /** Turns the chip into a removable tag. */
  onRemove?: () => void;
}) {
  const { colors, tints, radius, spacing } = useTheme();

  return (
    <PressableScale
      onPress={onRemove ?? onPress}
      disabled={disabled}
      hitSlop={4}
      accessibilityLabel={onRemove ? `Remove ${label}` : label}
      accessibilityState={{ selected, disabled }}
      style={{
        minHeight: 38,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 6,
        paddingHorizontal: spacing.md + 2,
        borderRadius: radius.full,
        borderWidth: 1,
        borderColor: selected ? colors.secondary : colors.border,
        backgroundColor: selected ? colors.secondary : colors.surface,
        opacity: disabled ? 0.5 : 1,
      }}
    >
      <AppText
        variant="bodySm"
        weight={selected ? '600' : '400'}
        style={[
          selected ? { color: tints.onSecondary } : null,
          disabled ? { textDecorationLine: 'line-through' } : null,
        ]}
      >
        {label}
      </AppText>
      {onRemove ? <X size={14} color={selected ? tints.onSecondary : colors.textMuted} /> : null}
    </PressableScale>
  );
}
