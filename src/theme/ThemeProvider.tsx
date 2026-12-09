import React, { createContext, useContext, useEffect } from 'react';
import { useThemeStore } from '../stores/useThemeStore';
import { StoreConfig, StoreTheme, ThemeColorTokens } from '../types/platform';

interface ThemeContextValue {
  colors: ThemeColorTokens;
  mode: 'light' | 'dark';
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
  const toggleMode = useThemeStore((s) => s.toggleMode);
  const loadBootstrap = useThemeStore((s) => s.loadBootstrap);
  const getActiveColors = useThemeStore((s) => s.getActiveColors);

  useEffect(() => {
    void loadBootstrap();
  }, [loadBootstrap]);

  const colors = getActiveColors();

  return (
    <ThemeContext.Provider
      value={{
        colors,
        mode,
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
