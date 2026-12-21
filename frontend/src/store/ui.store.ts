import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export interface ToastMessage {
  id: string;
  type: 'success' | 'error' | 'warning' | 'info';
  title: string;
  description?: string;
}

interface UIState {
  announcementDismissed: boolean;
  adminSidebarCollapsed: boolean;
  recentlyViewedIds: string[];
  toasts: ToastMessage[];
  dismissAnnouncement: () => void;
  toggleAdminSidebar: () => void;
  addRecentlyViewed: (productId: string) => void;
  pushToast: (toast: Omit<ToastMessage, 'id'>) => void;
  removeToast: (id: string) => void;
}

export const useUIStore = create<UIState>()(
  persist(
    (set) => ({
      announcementDismissed: false,
      adminSidebarCollapsed: false,
      recentlyViewedIds: [],
      toasts: [],
      dismissAnnouncement: () => set({ announcementDismissed: true }),
      toggleAdminSidebar: () =>
        set((state) => ({ adminSidebarCollapsed: !state.adminSidebarCollapsed })),
      addRecentlyViewed: (productId) =>
        set((state) => ({
          recentlyViewedIds: [
            productId,
            ...state.recentlyViewedIds.filter((id) => id !== productId),
          ].slice(0, 6),
        })),
      pushToast: (toast) => {
        const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
        set((state) => ({
          toasts: [...state.toasts, { ...toast, id }],
        }));
        setTimeout(() => {
          set((state) => ({
            toasts: state.toasts.filter((t) => t.id !== id),
          }));
        }, 4000);
      },
      removeToast: (id) =>
        set((state) => ({
          toasts: state.toasts.filter((t) => t.id !== id),
        })),
    }),
    {
      name: 'aurelia-ui',
      partialize: (state) => ({
        announcementDismissed: state.announcementDismissed,
        adminSidebarCollapsed: state.adminSidebarCollapsed,
        recentlyViewedIds: state.recentlyViewedIds,
      }),
    }
  )
);
