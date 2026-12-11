import { Eye, EyeOff, type LucideIcon } from 'lucide-react-native';
import React, { forwardRef, useState } from 'react';
import { Pressable, StyleProp, TextInput, TextInputProps, View, ViewStyle } from 'react-native';
import { useTheme } from '../../theme/ThemeProvider';
import { AppText } from './AppText';

interface AppInputProps extends TextInputProps {
  label?: string;
  error?: string;
  hint?: string;
  icon?: LucideIcon;
  containerStyle?: StyleProp<ViewStyle>;
  isPassword?: boolean;
}

export type AppInputRef = React.ComponentRef<typeof TextInput>;

export const AppInput = forwardRef<AppInputRef, AppInputProps>(function AppInputField(
  { label, error, hint, icon: Icon, containerStyle, isPassword = false, style, ...rest },
  ref,
) {
  const { colors, tints, radius, spacing, typography } = useTheme();
  const [focused, setFocused] = useState(false);
  const [hidden, setHidden] = useState(isPassword);

  // Filled field at rest; it lifts onto the surface with a brand outline while typing.
  const borderColor = error ? colors.error : focused ? colors.text : 'transparent';

  return (
    <View style={[{ marginBottom: spacing.lg }, containerStyle]}>
      {label ? (
        <AppText variant="bodySm" weight="600" style={{ marginBottom: 6 }}>
          {label}
        </AppText>
      ) : null}

      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          minHeight: 52,
          borderWidth: 1.5,
          borderColor,
          borderRadius: radius.md,
          backgroundColor: error ? tints.errorSoft : focused ? colors.surface : tints.sunken,
          paddingHorizontal: spacing.md + 2,
          gap: spacing.sm + 2,
        }}
      >
        {Icon ? (
          <Icon size={18} color={focused ? colors.text : colors.textMuted} strokeWidth={1.8} />
        ) : null}

        <TextInput
          accessibilityLabel={label ?? rest.placeholder}
          maxFontSizeMultiplier={1.35}
          {...rest}
          ref={ref}
          secureTextEntry={isPassword ? hidden : rest.secureTextEntry}
          placeholderTextColor={colors.textMuted}
          selectionColor={colors.primary}
          onFocus={(e) => {
            setFocused(true);
            rest.onFocus?.(e);
          }}
          onBlur={(e) => {
            setFocused(false);
            rest.onBlur?.(e);
          }}
          style={[
            typography.input,
            { flex: 1, color: colors.text, paddingVertical: 10 },
            style,
          ]}
        />

        {isPassword ? (
          <Pressable
            onPress={() => setHidden((v) => !v)}
            hitSlop={12}
            accessibilityRole="button"
            accessibilityLabel={hidden ? 'Show password' : 'Hide password'}
          >
            {hidden ? (
              <Eye size={19} color={colors.textMuted} />
            ) : (
              <EyeOff size={19} color={colors.textMuted} />
            )}
          </Pressable>
        ) : null}
      </View>

      {error || hint ? (
        <AppText
          variant="caption"
          tone={error ? 'error' : 'muted'}
          accessibilityLiveRegion={error ? 'polite' : 'none'}
          style={{ marginTop: 6 }}
        >
          {error || hint}
        </AppText>
      ) : null}
    </View>
  );
});
