import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { apiFetch, configureMobileApiAuth } from '../services/api';
import { safeAsyncStorage } from '../services/storage';
import { AuthUser, CustomerProfile } from '../types/platform';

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
  /** Customer-only: phone, birthday and the like. Null until loaded. */
  profile: CustomerProfile | null;
  loadProfile: () => Promise<void>;
  updateProfile: (
    changes: Partial<Pick<CustomerProfile, 'name' | 'phone' | 'dateOfBirth' | 'gender'>>,
  ) => Promise<void>;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => ({
      user: null,
      accessToken: null,
      refreshToken: null,
      hasHydrated: false,
      profile: null,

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
          profile: null,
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
          profile: null,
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
          set({ accessToken: null, refreshToken: null, user: null, profile: null });
        }
      },

      loadProfile: async () => {
        const res = await apiFetch<{ success: boolean; data: CustomerProfile }>(
          '/storefront/profile',
        );
        set({ profile: res.data });
      },

      updateProfile: async (changes) => {
        const res = await apiFetch<{ success: boolean; data: CustomerProfile }>(
          '/storefront/profile',
          { method: 'PATCH', body: JSON.stringify(changes) },
        );
        const user = get().user;
        set({
          profile: res.data,
          user: user ? { ...user, name: res.data.name } : user,
        });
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
        profile: state.profile,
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
    useAuthStore.setState({
      accessToken: null,
      refreshToken: null,
      user: null,
      profile: null,
    }),
});
