import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { apiFetch, configureMobileApiAuth } from '../services/api';
import { safeAsyncStorage } from '../services/storage';
import { AuthUser } from '../types/platform';

interface AuthState {
  user: AuthUser | null;
  accessToken: string | null;
  refreshToken: string | null;
  hasHydrated: boolean;
  setHasHydrated: (hydrated: boolean) => void;
  login: (email: string, password: string) => Promise<void>;
  register: (name: string, email: string, password: string, phone?: string) => Promise<void>;
  logout: () => Promise<void>;
  hasPermission: (permission: string) => boolean;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => ({
      user: null,
      accessToken: null,
      refreshToken: null,
      hasHydrated: false,

      setHasHydrated: (hydrated) => set({ hasHydrated: hydrated }),

      login: async (email, password) => {
        const res = await apiFetch<{
          success: boolean;
          data: { accessToken: string; refreshToken: string; user: AuthUser };
        }>('/auth/login', {
          method: 'POST',
          body: JSON.stringify({ email, password }),
          skipAuthRefresh: true,
        });

        set({
          accessToken: res.data.accessToken,
          refreshToken: res.data.refreshToken,
          user: res.data.user,
        });
      },

      register: async (name, email, password, phone) => {
        const res = await apiFetch<{
          success: boolean;
          data: { accessToken: string; refreshToken: string; user: AuthUser };
        }>('/auth/register', {
          method: 'POST',
          body: JSON.stringify({ name, email, password, phone }),
          skipAuthRefresh: true,
        });

        set({
          accessToken: res.data.accessToken,
          refreshToken: res.data.refreshToken,
          user: res.data.user,
        });
      },

      logout: async () => {
        const { refreshToken } = get();
        try {
          await apiFetch('/auth/logout', {
            method: 'POST',
            body: JSON.stringify({ refreshToken }),
            skipAuthRefresh: true,
          });
        } catch {
          // clear local session even if server is unreachable
        } finally {
          set({ accessToken: null, refreshToken: null, user: null });
        }
      },

      hasPermission: (permission) => {
        const perms = get().user?.role.permissions ?? [];
        return perms.includes('*') || perms.includes(permission);
      },
    }),
    {
      name: 'emapp-auth-storage',
      storage: createJSONStorage(() => safeAsyncStorage),
      partialize: (state) => ({
        user: state.user,
        accessToken: state.accessToken,
        refreshToken: state.refreshToken,
      }),
      onRehydrateStorage: () => (state) => {
        state?.setHasHydrated(true);
      },
    },
  ),
);

configureMobileApiAuth({
  getTokens: () => {
    const { accessToken, refreshToken } = useAuthStore.getState();
    return { accessToken, refreshToken };
  },
  onTokensRefreshed: (accessToken, refreshToken) =>
    useAuthStore.setState({ accessToken, refreshToken }),
  onAuthFailure: () =>
    useAuthStore.setState({ accessToken: null, refreshToken: null, user: null }),
});
