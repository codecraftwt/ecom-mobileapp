import { Platform, TextStyle, ViewStyle } from 'react-native';
import { StoreTheme } from '../types/platform';

export const SPACING = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  xxl: 32,
} as const;

export type SpacingScale = typeof SPACING;

export interface RadiusScale {
  sm: number;
  md: number;
  lg: number;
  full: number;
}

export interface FontWeightFamily {
  regular: string;
  semiBold: string;
  bold: string;
}

/**
 * Maps to the bundled .ttf font files in src/assets/fonts/ and android/app/src/main/assets/fonts/.
 */
export const BUNDLED_FONTS: Record<string, FontWeightFamily> = {
  poppins: {
    regular: 'Poppins-Regular',
    semiBold: 'Poppins-SemiBold',
    bold: 'Poppins-Bold',
  },
  montserrat: {
    regular: 'Montserrat-Regular',
    semiBold: 'Montserrat-SemiBold',
    bold: 'Montserrat-Bold',
  },
  rubik: {
    regular: 'Rubik-Regular',
    semiBold: 'Rubik-SemiBold',
    bold: 'Rubik-Bold',
  },
  intrepid: {
    regular: 'Intrepid',
    semiBold: 'Intrepid',
    bold: 'Intrepid',
  },
};

export interface TypographyScale {
  fonts: FontWeightFamily;
  headingFonts: FontWeightFamily;
  /** Large, light headline face for banners and hero moments. */
  editorial: TextStyle;
  display: TextStyle;
  h1: TextStyle;
  h2: TextStyle;
  h3: TextStyle;
  body: TextStyle;
  bodySm: TextStyle;
  caption: TextStyle;
  button: TextStyle;
  /** Body text for TextInput: Android clips typed text when a line height is set. */
  input: TextStyle;
}

export interface ShadowScale {
  sm: ViewStyle;
  md: ViewStyle;
}

export function parseRadiusPx(value: string | undefined, fallback: number): number {
  if (!value) return fallback;
  const parsed = Number.parseFloat(value);
  return Number.isFinite(parsed) ? parsed : fallback;
}

function primaryFontName(cssFont?: string): string | undefined {
  return cssFont?.split(',')[0]?.trim().replace(/^['"]|['"]$/g, '').toLowerCase();
}

export function resolveBundledFontFamily(cssFont?: string): FontWeightFamily {
  const primary = primaryFontName(cssFont);
  if (primary && BUNDLED_FONTS[primary]) {
    return BUNDLED_FONTS[primary];
  }
  return BUNDLED_FONTS.rubik;
}

export function buildRadiusScale(theme?: StoreTheme | null): RadiusScale {
  return {
    sm: parseRadiusPx(theme?.radius?.sm, 8),
    md: parseRadiusPx(theme?.radius?.md, 12),
    lg: parseRadiusPx(theme?.radius?.lg, 18),
    full: 9999,
  };
}

export function buildTypographyScale(theme?: StoreTheme | null): TypographyScale {
  const fonts = resolveBundledFontFamily(theme?.typography?.fontFamily);
  const headingFonts = theme?.typography?.headingFontFamily
    ? resolveBundledFontFamily(theme.typography.headingFontFamily)
    : fonts;

  // A store that picked a bundled heading font gets it in hero headlines too.
  const headingKey = primaryFontName(
    theme?.typography?.headingFontFamily || theme?.typography?.fontFamily,
  );
  const editorialFont =
    headingKey && BUNDLED_FONTS[headingKey] ? headingFonts.semiBold : BUNDLED_FONTS.intrepid.regular;

  return {
    fonts,
    headingFonts,
    editorial: { fontFamily: editorialFont, fontSize: 32, lineHeight: 37, letterSpacing: -0.6 },
    display: { fontFamily: headingFonts.bold, fontSize: 28, lineHeight: 34, letterSpacing: -0.5 },
    h1: { fontFamily: headingFonts.semiBold, fontSize: 22, lineHeight: 28, letterSpacing: -0.3 },
    h2: { fontFamily: headingFonts.semiBold, fontSize: 18, lineHeight: 24, letterSpacing: -0.2 },
    h3: { fontFamily: headingFonts.semiBold, fontSize: 15, lineHeight: 21 },
    body: { fontFamily: fonts.regular, fontSize: 15, lineHeight: 22 },
    bodySm: { fontFamily: fonts.regular, fontSize: 13, lineHeight: 19 },
    caption: { fontFamily: fonts.regular, fontSize: 12, lineHeight: 16 },
    button: { fontFamily: fonts.semiBold, fontSize: 15, lineHeight: 20 },
    input: { fontFamily: fonts.regular, fontSize: 15 },
  };
}

export const SHADOWS: ShadowScale = {
  sm: Platform.select({
    ios: {
      shadowColor: '#1C1420',
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.06,
      shadowRadius: 6,
    },
    android: { elevation: 2 },
    default: {},
  }) as ViewStyle,
  md: Platform.select({
    ios: {
      shadowColor: '#1C1420',
      shadowOffset: { width: 0, height: 6 },
      shadowOpacity: 0.1,
      shadowRadius: 14,
    },
    android: { elevation: 5 },
    default: {},
  }) as ViewStyle,
};
