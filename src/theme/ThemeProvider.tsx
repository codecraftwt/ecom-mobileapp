import React, { createContext, useContext, useEffect, useMemo } from 'react';
import { useThemeStore } from '../stores/useThemeStore';
import { StoreConfig, StoreTheme, ThemeColorTokens } from '../types/platform';
import {
  buildRadiusScale,
  buildTypographyScale,
  RadiusScale,
  SHADOWS,
  ShadowScale,
  SPACING,
  SpacingScale,
  TypographyScale,
} from './tokens';

interface ThemeContextValue {
  colors: ThemeColorTokens;
  typography: TypographyScale;
  spacing: SpacingScale;
  radius: RadiusScale;
  shadows: ShadowScale;
  mode: 'light' | 'dark';
  isLoaded: boolean;
  store: StoreConfig | null;
  theme: StoreTheme | null;
  toggleMode: () => void;
  refreshConfig: () => Promise<void>;
}

const ThemeContext = createContext<ThemeContextValue | null>(null);

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const store = useThemeStore((s) => s.store);
  const theme = useThemeStore((s) => s.theme);
  const mode = useThemeStore((s) => s.mode);
  const isLoaded = useThemeStore((s) => s.isLoaded);
  const toggleMode = useThemeStore((s) => s.toggleMode);
  const loadBootstrap = useThemeStore((s) => s.loadBootstrap);
  const getActiveColors = useThemeStore((s) => s.getActiveColors);

  useEffect(() => {
    void loadBootstrap();
  }, [loadBootstrap]);

  const colors = getActiveColors();
  const typography = useMemo(() => buildTypographyScale(theme), [theme]);
  const radius = useMemo(() => buildRadiusScale(theme), [theme]);

  return (
    <ThemeContext.Provider
      value={{
        colors,
        typography,
        spacing: SPACING,
        radius,
        shadows: SHADOWS,
        mode,
        isLoaded,
        store,
        theme,
        toggleMode,
        refreshConfig: loadBootstrap,
      }}
    >
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme(): ThemeContextValue {
  const ctx = useContext(ThemeContext);
  if (!ctx) {
    throw new Error('useTheme must be used inside ThemeProvider');
  }
  return ctx;
}
