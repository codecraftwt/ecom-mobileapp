import React from 'react';
import { StyleProp, Text, TextProps, TextStyle } from 'react-native';
import { useTheme } from '../../theme/ThemeProvider';

type TextVariant = 'display' | 'h1' | 'h2' | 'h3' | 'body' | 'bodySm' | 'caption' | 'button';
type TextTone = 'text' | 'muted' | 'primary' | 'primaryForeground' | 'success' | 'warning' | 'error' | 'accent';

interface AppTextProps extends TextProps {
  variant?: TextVariant;
  tone?: TextTone;
  weight?: '400' | '500' | '600' | '700' | '800';
  align?: TextStyle['textAlign'];
  style?: StyleProp<TextStyle>;
}

export function AppText({
  variant = 'body',
  tone = 'text',
  weight,
  align,
  style,
  children,
  ...rest
}: AppTextProps) {
  const { colors, typography } = useTheme();

  const colorMap: Record<TextTone, string> = {
    text: colors.text,
    muted: colors.textMuted,
    primary: colors.primary,
    primaryForeground: colors.primaryForeground,
    success: colors.success,
    warning: colors.warning,
    error: colors.error,
    accent: colors.accent,
  };

  // Map weight to the actual bundled .ttf font file so Android renders crisp weights
  const isHeading = variant === 'display' || variant === 'h1' || variant === 'h2' || variant === 'h3';
  const fontSet = isHeading ? typography.headingFonts : typography.fonts;
  const weightFontFamily =
    weight === '700' || weight === '800'
      ? fontSet.bold
      : weight === '600' || weight === '500'
        ? fontSet.semiBold
        : weight === '400'
          ? fontSet.regular
          : undefined;

  return (
    <Text
      style={[
        typography[variant],
        { color: colorMap[tone] },
        weightFontFamily ? { fontFamily: weightFontFamily } : null,
        align ? { textAlign: align } : null,
        style,
      ]}
      {...rest}
    >
      {children}
    </Text>
  );
}
