import { Appearance } from 'react-native';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { apiFetch } from '../services/api';
import { safeAsyncStorage } from '../services/storage';
import { BootstrapPayload, StoreConfig, StoreTheme, ThemeColorTokens } from '../types/platform';

const FALLBACK_LIGHT: ThemeColorTokens = {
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
};

const FALLBACK_DARK: ThemeColorTokens = {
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
};

interface ThemeState {
  store: StoreConfig | null;
  theme: StoreTheme | null;
  mode: 'light' | 'dark';
  hasUserChosenMode: boolean;
  isLoaded: boolean;
  loadBootstrap: () => Promise<void>;
  toggleMode: () => void;
  getActiveColors: () => ThemeColorTokens;
}

export const useThemeStore = create<ThemeState>()(
  persist(
    (set, get) => ({
      store: null,
      theme: null,
      mode: Appearance.getColorScheme() === 'dark' ? 'dark' : 'light',
      hasUserChosenMode: false,
      isLoaded: false,

      loadBootstrap: async () => {
        try {
          const res = await apiFetch<{ success: boolean; data: BootstrapPayload }>(
            '/config/bootstrap',
            { skipAuthRefresh: true },
          );
          const defaultMode = res.data.theme.defaultMode;
          const resolvedMode: 'light' | 'dark' = get().hasUserChosenMode
            ? get().mode
            : defaultMode === 'system'
              ? Appearance.getColorScheme() === 'dark'
                ? 'dark'
                : 'light'
              : defaultMode;

          set({
            store: res.data.store,
            theme: res.data.theme,
            mode: resolvedMode,
            isLoaded: true,
          });
        } catch {
          set({ isLoaded: true });
        }
      },

      toggleMode: () => {
        set((state) => ({
          mode: state.mode === 'light' ? 'dark' : 'light',
          hasUserChosenMode: true,
        }));
      },

      getActiveColors: () => {
        const { theme, mode } = get();
        if (!theme) {
          return mode === 'dark' ? FALLBACK_DARK : FALLBACK_LIGHT;
        }
        return mode === 'dark' ? theme.colors.dark : theme.colors.light;
      },
    }),
    {
      name: 'emapp-theme-storage',
      storage: createJSONStorage(() => safeAsyncStorage),
      partialize: (state) => ({
        store: state.store,
        theme: state.theme,
        mode: state.mode,
        hasUserChosenMode: state.hasUserChosenMode,
      }),
    },
  ),
);
