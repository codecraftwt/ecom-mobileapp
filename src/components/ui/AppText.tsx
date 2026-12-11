import React from 'react';
import { StyleProp, Text, TextProps, TextStyle } from 'react-native';
import { useTheme } from '../../theme/ThemeProvider';

type TextVariant = 'editorial' | 'display' | 'h1' | 'h2' | 'h3' | 'body' | 'bodySm' | 'caption' | 'button';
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
  const { colors, tints, typography } = useTheme();

  const colorMap: Record<TextTone, string> = {
    text: colors.text,
    muted: colors.textMuted,
    primary: colors.primary,
    primaryForeground: colors.primaryForeground,
    success: colors.success,
    warning: colors.warning,
    error: colors.error,
    accent: tints.accentText,
  };

  // Map weight to the actual bundled .ttf font file so Android renders crisp weights
  const isHeading = ['display', 'h1', 'h2', 'h3'].includes(variant);
  const fontSet = isHeading ? typography.headingFonts : typography.fonts;
  const weightFontFamily =
    weight === '700' || weight === '800'
      ? fontSet.bold
      : weight === '600' || weight === '500'
        ? fontSet.semiBold
        : weight === '400'
          ? fontSet.regular
          : undefined;

  // Intrepid's space glyph is about twice as wide as it should be at headline sizes.
  const tightenSpaces =
    variant === 'editorial' &&
    typography.editorial.fontFamily === 'Intrepid' &&
    typeof children === 'string';

  return (
    <Text
      maxFontSizeMultiplier={1.35}
      style={[
        typography[variant],
        { color: colorMap[tone] },
        weightFontFamily ? { fontFamily: weightFontFamily } : null,
        align ? { textAlign: align } : null,
        style,
      ]}
      {...rest}
    >
      {tightenSpaces ? children.replace(/ /g, '\u2005') : children}
    </Text>
  );
}
