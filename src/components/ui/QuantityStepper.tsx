import { Minus, Plus, Trash2 } from 'lucide-react-native';
import React from 'react';
import { ActivityIndicator, Pressable, View } from 'react-native';
import { useTheme } from '../../theme/ThemeProvider';
import { AppText } from './AppText';

export function QuantityStepper({
  value,
  min = 1,
  max,
  busy = false,
  onChange,
}: {
  value: number;
  /** With 0, the last step down removes the item and shows a bin. */
  min?: 0 | 1;
  max?: number;
  busy?: boolean;
  onChange: (next: number) => void;
}) {
  const { colors, radius } = useTheme();
  // Same green stepper as the ADD button on product cards.
  const fg = colors.primaryForeground;
  const removes = min === 0 && value === 1;

  const step = (next: number, label: string, enabled: boolean, icon: React.ReactNode) => (
    <Pressable
      onPress={() => onChange(next)}
      disabled={!enabled || busy}
      hitSlop={{ top: 6, bottom: 6 }}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: !enabled || busy }}
      style={({ pressed }) => ({
        width: 34,
        height: 34,
        alignItems: 'center',
        justifyContent: 'center',
        opacity: !enabled ? 0.4 : pressed ? 0.6 : 1,
      })}
    >
      {icon}
    </Pressable>
  );

  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        alignSelf: 'flex-start',
        borderRadius: radius.sm,
        backgroundColor: colors.primary,
      }}
    >
      {step(
        value - 1,
        removes ? 'Remove item' : 'Decrease quantity',
        value > min,
        removes ? (
          <Trash2 size={14} color={fg} strokeWidth={2.4} />
        ) : (
          <Minus size={14} color={fg} strokeWidth={3} />
        ),
      )}
      <View style={{ minWidth: 26, alignItems: 'center' }}>
        {busy ? (
          <ActivityIndicator size="small" color={fg} />
        ) : (
          <AppText weight="700" style={{ color: fg }} accessibilityLabel={`Quantity ${value}`}>
            {value}
          </AppText>
        )}
      </View>
      {step(
        value + 1,
        'Increase quantity',
        max === undefined || value < max,
        <Plus size={14} color={fg} strokeWidth={3} />,
      )}
    </View>
  );
}
