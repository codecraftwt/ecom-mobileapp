import { Appearance } from 'react-native';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { apiFetch } from '../services/api';
import { safeAsyncStorage } from '../services/storage';
import { resolveColors } from '../theme/palette';
import { BootstrapPayload, StoreConfig, StoreTheme, ThemeColorTokens } from '../types/platform';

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
            // The splash waits on this, and the last saved theme is a fine stand-in.
            { skipAuthRefresh: true, timeoutMs: 6000 },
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
        return resolveColors(theme, mode);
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
