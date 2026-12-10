import { Eye, EyeOff, type LucideIcon } from 'lucide-react-native';
import React, { useState } from 'react';
import {
  StyleProp,
  TextInput,
  TextInputProps,
  TouchableOpacity,
  View,
  ViewStyle,
} from 'react-native';
import { useTheme } from '../../theme/ThemeProvider';
import { AppText } from './AppText';

interface AppInputProps extends TextInputProps {
  label?: string;
  error?: string;
  icon?: LucideIcon;
  containerStyle?: StyleProp<ViewStyle>;
  isPassword?: boolean;
}

export function AppInput({
  label,
  error,
  icon: Icon,
  containerStyle,
  isPassword = false,
  style,
  ...rest
}: AppInputProps) {
  const { colors, radius, spacing, typography } = useTheme();
  const [focused, setFocused] = useState(false);
  const [hidden, setHidden] = useState(isPassword);

  const borderColor = error
    ? colors.error
    : focused
      ? colors.primary
      : colors.border;

  return (
    <View style={[{ marginBottom: spacing.md }, containerStyle]}>
      {label ? (
        <AppText variant="bodySm" weight="600" style={{ marginBottom: spacing.xs }}>
          {label}
        </AppText>
      ) : null}

      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          borderWidth: 1,
          borderColor,
          borderRadius: radius.md,
          backgroundColor: colors.surface,
          paddingHorizontal: spacing.md,
          gap: spacing.sm,
        }}
      >
        {Icon ? <Icon size={17} color={focused ? colors.primary : colors.textMuted} /> : null}

        <TextInput
          {...rest}
          secureTextEntry={isPassword ? hidden : rest.secureTextEntry}
          placeholderTextColor={colors.textMuted}
          onFocus={(e) => {
            setFocused(true);
            rest.onFocus?.(e);
          }}
          onBlur={(e) => {
            setFocused(false);
            rest.onBlur?.(e);
          }}
          style={[
            typography.body,
            {
              flex: 1,
              color: colors.text,
              paddingVertical: 11,
            },
            style,
          ]}
        />

        {isPassword ? (
          <TouchableOpacity
            onPress={() => setHidden((v) => !v)}
            style={{ paddingLeft: spacing.xs, paddingVertical: spacing.xs }}
          >
            {hidden ? (
              <Eye size={18} color={colors.textMuted} />
            ) : (
              <EyeOff size={18} color={colors.primary} />
            )}
          </TouchableOpacity>
        ) : null}
      </View>

      {error ? (
        <AppText variant="caption" tone="error" style={{ marginTop: spacing.xs }}>
          {error}
        </AppText>
      ) : null}
    </View>
  );
}
