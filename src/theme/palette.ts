import { StoreTheme, ThemeColorTokens } from '../types/platform';
import { contrastRatio, mix, readableOn, withAlpha } from '../utils/color';

/**
 * Colours the API ships when nobody has opened Theme Studio yet
 * (mirrors DEFAULT_LIGHT_COLORS / DEFAULT_DARK_COLORS in emapi's StoreTheme model).
 */
const PLATFORM_DEFAULTS: Record<'light' | 'dark', ThemeColorTokens> = {
  light: {
    primary: '#2563EB',
    primaryForeground: '#FFFFFF',
    secondary: '#0F172A',
    accent: '#7C3AED',
    background: '#F8FAFC',
    surface: '#FFFFFF',
    text: '#0F172A',
    textMuted: '#64748B',
    border: '#E2E8F0',
    success: '#16A34A',
    warning: '#D97706',
    error: '#DC2626',
  },
  dark: {
    primary: '#3B82F6',
    primaryForeground: '#FFFFFF',
    secondary: '#E2E8F0',
    accent: '#8B5CF6',
    background: '#0B1120',
    surface: '#111827',
    text: '#F8FAFC',
    textMuted: '#94A3B8',
    border: '#1F2937',
    success: '#22C55E',
    warning: '#F59E0B',
    error: '#EF4444',
  },
};

/** The app's own look, used for every token the store has not customised. */
export const BRAND_COLORS: Record<'light' | 'dark', ThemeColorTokens> = {
  light: {
    primary: '#B5124E',
    primaryForeground: '#FFFFFF',
    secondary: '#2B1433',
    accent: '#A8520A',
    background: '#F6F4F7',
    surface: '#FFFFFF',
    text: '#1C1420',
    textMuted: '#6B6273',
    border: '#E7E2EA',
    success: '#0B7A4B',
    warning: '#9A5B00',
    error: '#C4301C',
  },
  dark: {
    primary: '#FF7AA2',
    primaryForeground: '#33081A',
    secondary: '#EBE3EF',
    accent: '#F2A65A',
    background: '#120E15',
    surface: '#1D1821',
    text: '#F6F2F8',
    textMuted: '#ADA3B5',
    border: '#352E3B',
    success: '#4CCB91',
    warning: '#EDB04C',
    error: '#FF8A75',
  },
};

// Tokens that only make sense together: customising one opts the whole group out.
const TOKEN_GROUPS: Array<Array<keyof ThemeColorTokens>> = [
  ['primary', 'primaryForeground'],
  ['secondary'],
  ['accent'],
  ['background', 'surface', 'text', 'textMuted', 'border'],
  ['success'],
  ['warning'],
  ['error'],
];

/** Store colours win; tokens still at the platform default fall back to the app's own palette. */
export function resolveColors(
  theme: StoreTheme | null,
  mode: 'light' | 'dark',
): ThemeColorTokens {
  const brand = BRAND_COLORS[mode];
  const fromStore = theme?.colors?.[mode];
  if (!fromStore) return brand;

  const defaults = PLATFORM_DEFAULTS[mode];
  const resolved = { ...brand };
  TOKEN_GROUPS.forEach((group) => {
    const customised = group.some(
      (key) => fromStore[key] && fromStore[key].toUpperCase() !== defaults[key],
    );
    if (customised) {
      group.forEach((key) => {
        resolved[key] = fromStore[key] || brand[key];
      });
    }
  });
  return resolved;
}

/** Fixed gradients that carry white text, for accents beside the brand colour. */
export const VIVID = {
  violet: { from: '#34165F', to: '#7A3FC4' },
  teal: { from: '#063F45', to: '#0F766E' },
  orange: { from: '#6B230A', to: '#B34C14' },
  blue: { from: '#12296B', to: '#2B5FC2' },
};

export interface ThemeTints {
  /** Page background with a wash of the brand colour, so white cards stand out. */
  canvas: string;
  primarySoft: string;
  accentSoft: string;
  successSoft: string;
  warningSoft: string;
  errorSoft: string;
  /** Wells behind product photos, inputs and steppers. */
  sunken: string;
  skeleton: string;
  scrim: string;
  onSecondary: string;
  onError: string;
  /** Brand gradient that always carries white text, in both modes. */
  heroFrom: string;
  heroTo: string;
}

function darkenForWhiteText(color: string): string {
  let result = color;
  for (let i = 0; i < 12 && contrastRatio(result, '#FFFFFF') < 5; i += 1) {
    result = mix(result, '#14081C', 0.12);
  }
  return result;
}

export function buildTints(
  colors: ThemeColorTokens,
  lightPrimary: string,
  mode: 'light' | 'dark',
): ThemeTints {
  const soft = mode === 'dark' ? 0.16 : 0.09;
  const onSurface = (color: string) => mix(colors.surface, color, soft);
  const heroTo = darkenForWhiteText(lightPrimary);

  return {
    canvas: mix(colors.background, colors.primary, mode === 'dark' ? 0.05 : 0.09),
    primarySoft: onSurface(colors.primary),
    accentSoft: onSurface(colors.accent),
    successSoft: onSurface(colors.success),
    warningSoft: onSurface(colors.warning),
    errorSoft: onSurface(colors.error),
    sunken: mix(colors.surface, colors.text, mode === 'dark' ? 0.07 : 0.045),
    skeleton: mix(colors.surface, colors.text, mode === 'dark' ? 0.12 : 0.08),
    scrim: withAlpha('#0D0710', 0.56),
    onSecondary: readableOn(colors.secondary),
    onError: readableOn(colors.error),
    heroFrom: mix(heroTo, '#14081C', 0.72),
    heroTo,
  };
}
