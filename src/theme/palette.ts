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

/**
 * The app's own identity, used for every token the store has not customised.
 *
 * Quick-commerce language with a job for each colour:
 * - sunny yellow (accent): the brand surface, headers and highlights, always with ink text;
 * - pale yellow washes (tints.cream / accentSoft): calm section backgrounds;
 * - ink (secondary / text): type, selection and the active tab;
 * - leaf green (primary): actions only, ADD, steppers, cart bar and checkout.
 * White cards on a near-white page keep product photos true to colour.
 */
export const BRAND_COLORS: Record<'light' | 'dark', ThemeColorTokens> = {
  light: {
    primary: '#178A3B',
    primaryForeground: '#FFFFFF',
    secondary: '#1A1A1A',
    accent: '#FFD23F',
    background: '#F6F7F9',
    surface: '#FFFFFF',
    text: '#1A1A1A',
    textMuted: '#6B6B6B',
    border: '#ECECEC',
    success: '#178A3B',
    warning: '#B25E00',
    error: '#D63A2F',
  },
  dark: {
    primary: '#45C96E',
    primaryForeground: '#052611',
    secondary: '#F2F2F2',
    accent: '#F5CB45',
    background: '#0E0E0E',
    surface: '#1A1A1A',
    text: '#F4F4F4',
    textMuted: '#A3A3A3',
    border: '#2A2A2A',
    success: '#45C96E',
    warning: '#F5B451',
    error: '#FF7A6E',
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

/** Fixed gradients that carry white text, for banners beside the yellow brand. */
export const VIVID = {
  violet: { from: '#3F2785', to: '#7454D1' },
  teal: { from: '#0B5A53', to: '#13887B' },
  orange: { from: '#9A3412', to: '#D9581F' },
  blue: { from: '#1C3A86', to: '#3563D9' },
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
  /** Text on the accent colour (apricot carries navy text, not white). */
  onAccent: string;
  /** The accent deepened until it is readable as text on the surface. */
  accentText: string;
  /** Ink gradient that always carries white text, in both modes. */
  heroFrom: string;
  heroTo: string;
  /** Pale yellow wash behind the header fade and highlighted sections. */
  cream: string;
  /** Header fade: brand yellow at the top melting into the page. */
  headerTop: string;
  headerBottom: string;
}

function readableAccent(accent: string, surface: string, mode: 'light' | 'dark'): string {
  let result = accent;
  const toward = mode === 'dark' ? '#FFFFFF' : '#3A1A05';
  for (let i = 0; i < 14 && contrastRatio(result, surface) < 4.5; i += 1) {
    result = mix(result, toward, 0.1);
  }
  return result;
}

function darkenForWhiteText(color: string): string {
  let result = color;
  for (let i = 0; i < 12 && contrastRatio(result, '#FFFFFF') < 5; i += 1) {
    result = mix(result, '#000000', 0.12);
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
  // Ink, warmed a touch by the brand yellow; white text always reads on it.
  const heroTo = darkenForWhiteText(mix('#2A2722', lightPrimary, 0.06));

  return {
    canvas: colors.background,
    primarySoft: onSurface(colors.primary),
    accentSoft: onSurface(colors.accent),
    successSoft: onSurface(colors.success),
    warningSoft: onSurface(colors.warning),
    errorSoft: onSurface(colors.error),
    // Warm in light mode: the ivory base, a shade deeper.
    sunken: mix(colors.surface, colors.text, mode === 'dark' ? 0.07 : 0.04),
    skeleton: mix(colors.surface, colors.text, mode === 'dark' ? 0.12 : 0.08),
    scrim: withAlpha('#000000', 0.5),
    onSecondary: readableOn(colors.secondary),
    onError: readableOn(colors.error),
    onAccent: readableOn(colors.accent),
    accentText: readableAccent(colors.accent, colors.surface, mode),
    // A light, fresh sweep: same hue, only a little deeper at one end.
    heroFrom: mix(heroTo, '#000000', 0.5),
    heroTo,
    cream: mix(colors.surface, colors.accent, mode === 'dark' ? 0.1 : 0.16),
    headerTop: mode === 'dark' ? mix(colors.surface, colors.accent, 0.22) : colors.accent,
    headerBottom: mode === 'dark' ? colors.surface : mix(colors.surface, colors.accent, 0.28),
  };
}
