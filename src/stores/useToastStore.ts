import { create } from 'zustand';

export interface ToastMessage {
  id: number;
  message: string;
  tone: 'success' | 'error' | 'info';
  actionLabel?: string;
  onAction?: () => void;
}

interface ToastState {
  current: ToastMessage | null;
  show: (toast: Omit<ToastMessage, 'id'>) => void;
  hide: (id: number) => void;
}

let nextId = 1;

export const useToastStore = create<ToastState>()((set) => ({
  current: null,
  show: (toast) => {
    set({ current: { ...toast, id: nextId } });
    nextId += 1;
  },
  hide: (id) => set((s) => (s.current?.id === id ? { current: null } : s)),
}));

export const toast = {
  success: (message: string, action?: { label: string; onPress: () => void }) =>
    useToastStore.getState().show({
      message,
      tone: 'success',
      actionLabel: action?.label,
      onAction: action?.onPress,
    }),
  error: (message: string) => useToastStore.getState().show({ message, tone: 'error' }),
  info: (message: string) => useToastStore.getState().show({ message, tone: 'info' }),
};
