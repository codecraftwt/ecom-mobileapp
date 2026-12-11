import { type LucideIcon } from 'lucide-react-native';
import React from 'react';
import { ActivityIndicator, StyleProp, View, ViewStyle } from 'react-native';
import { useTheme } from '../../theme/ThemeProvider';
import { AppText } from './AppText';
import { PressableScale } from './PressableScale';

type ButtonVariant = 'primary' | 'secondary' | 'outline' | 'soft' | 'ghost' | 'danger';
type ButtonSize = 'sm' | 'md' | 'lg';

interface AppButtonProps {
  label: string;
  onPress: () => void;
  variant?: ButtonVariant;
  size?: ButtonSize;
  icon?: LucideIcon;
  loading?: boolean;
  disabled?: boolean;
  fullWidth?: boolean;
  style?: StyleProp<ViewStyle>;
}

const HEIGHT: Record<ButtonSize, number> = { sm: 38, md: 46, lg: 52 };

export function AppButton({
  label,
  onPress,
  variant = 'primary',
  size = 'md',
  icon: Icon,
  loading = false,
  disabled = false,
  fullWidth = false,
  style,
}: AppButtonProps) {
  const { colors, tints, radius, spacing } = useTheme();

  const look: Record<ButtonVariant, { bg: string; fg: string; border?: string }> = {
    // Green is kept for actions, so it always means "do this".
    primary: { bg: colors.primary, fg: colors.primaryForeground },
    secondary: { bg: colors.secondary, fg: tints.onSecondary },
    outline: { bg: colors.surface, fg: colors.text, border: colors.border },
    // Secondary actions sit in the brand's pale yellow, so green stays the one main action.
    soft: { bg: tints.cream, fg: colors.text, border: colors.accent },
    ghost: { bg: 'transparent', fg: colors.primary },
    danger: { bg: tints.errorSoft, fg: colors.error },
  };
  const { bg, fg, border } = look[variant];
  const isDisabled = disabled || loading;

  return (
    <PressableScale
      disabled={isDisabled}
      onPress={onPress}
      accessibilityLabel={label}
      accessibilityState={{ disabled: isDisabled, busy: loading }}
      hitSlop={size === 'sm' ? 4 : 0}
      style={[
        {
          height: HEIGHT[size],
          paddingHorizontal: size === 'sm' ? spacing.md + 2 : spacing.xl,
          borderRadius: radius.md,
          borderWidth: border ? 1 : 0,
          borderColor: border,
          backgroundColor: bg,
          alignItems: 'center',
          justifyContent: 'center',
          opacity: disabled ? 0.45 : 1,
          alignSelf: fullWidth ? 'stretch' : 'auto',
        },
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={fg} />
      ) : (
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm }}>
          {Icon ? <Icon size={size === 'sm' ? 15 : 18} color={fg} /> : null}
          <AppText
            variant="button"
            numberOfLines={1}
            style={[{ color: fg }, size === 'sm' ? { fontSize: 13, lineHeight: 18 } : null]}
          >
            {label}
          </AppText>
        </View>
      )}
    </PressableScale>
  );
}
