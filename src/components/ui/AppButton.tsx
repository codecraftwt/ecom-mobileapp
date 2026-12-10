import { type LucideIcon } from 'lucide-react-native';
import React from 'react';
import { ActivityIndicator, StyleProp, TouchableOpacity, View, ViewStyle } from 'react-native';
import { useTheme } from '../../theme/ThemeProvider';
import { AppText } from './AppText';

type ButtonVariant = 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger';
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
  const { colors, radius, spacing } = useTheme();

  const heightBySize: Record<ButtonSize, number> = {
    sm: 36,
    md: 46,
    lg: 52,
  };

  const bgByVariant: Record<ButtonVariant, string> = {
    primary: colors.primary,
    secondary: colors.secondary,
    outline: 'transparent',
    ghost: 'transparent',
    danger: colors.error,
  };

  const borderByVariant: Record<ButtonVariant, string> = {
    primary: colors.primary,
    secondary: colors.secondary,
    outline: colors.border,
    ghost: 'transparent',
    danger: colors.error,
  };

  const textToneByVariant: Record<
    ButtonVariant,
    'primaryForeground' | 'text' | 'primary'
  > = {
    primary: 'primaryForeground',
    secondary: 'primaryForeground',
    outline: 'text',
    ghost: 'primary',
    danger: 'primaryForeground',
  };

  const iconColor =
    variant === 'outline'
      ? colors.text
      : variant === 'ghost'
        ? colors.primary
        : colors.primaryForeground;

  const isDisabled = disabled || loading;

  return (
    <TouchableOpacity
      activeOpacity={0.8}
      disabled={isDisabled}
      onPress={onPress}
      style={[
        {
          height: heightBySize[size],
          paddingHorizontal: spacing.lg,
          borderRadius: radius.md,
          borderWidth: variant === 'outline' ? 1 : 0,
          borderColor: borderByVariant[variant],
          backgroundColor: bgByVariant[variant],
          alignItems: 'center',
          justifyContent: 'center',
          opacity: isDisabled ? 0.6 : 1,
          alignSelf: fullWidth ? 'stretch' : 'auto',
        },
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={iconColor} />
      ) : (
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm }}>
          {Icon ? <Icon size={16} color={iconColor} /> : null}
          <AppText variant="button" tone={textToneByVariant[variant]}>
            {label}
          </AppText>
        </View>
      )}
    </TouchableOpacity>
  );
}
