import { type LucideIcon } from 'lucide-react-native';
import React from 'react';
import { StyleProp, View, ViewStyle } from 'react-native';
import { useTheme } from '../../theme/ThemeProvider';
import { CountBadge } from './CountBadge';
import { PressableScale } from './PressableScale';

export function IconButton({
  icon: Icon,
  label,
  onPress,
  badge = 0,
  color,
  size = 22,
  filled = false,
  style,
}: {
  icon: LucideIcon;
  /** Spoken by screen readers; icon buttons have no visible text. */
  label: string;
  onPress: () => void;
  badge?: number;
  color?: string;
  size?: number;
  filled?: boolean;
  style?: StyleProp<ViewStyle>;
}) {
  const { colors, radius } = useTheme();

  return (
    <PressableScale
      onPress={onPress}
      scaleTo={0.9}
      accessibilityLabel={badge > 0 ? `${label}, ${badge}` : label}
      style={[
        {
          width: 44,
          height: 44,
          borderRadius: radius.full,
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: filled ? colors.surface : 'transparent',
        },
        style,
      ]}
    >
      <View>
        <Icon size={size} color={color ?? colors.text} strokeWidth={1.8} />
        <CountBadge count={badge} />
      </View>
    </PressableScale>
  );
}
