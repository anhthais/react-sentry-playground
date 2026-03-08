import { create } from 'zustand';
import { devtools, persist, createJSONStorage } from 'zustand/middleware';
import * as Sentry from '@sentry/react';

export interface User {
  id: string;
  name: string;
  email: string;
  role: 'admin' | 'user' | 'guest';
}

interface AuthState {
  user: User | null;
  token: string | null;
  isLoading: boolean;
  login: (user: User, token: string) => void;
  logout: () => void;
  setLoading: (loading: boolean) => void;
}

export const useAuthStore = create<AuthState>()(
  devtools(
    persist(
      (set) => ({
        user: null,
        token: null,
        isLoading: false,

        login: (user, token) => {
          set({ user, token }, false, 'auth/login');

          // After login, all subsequent Sentry events will be tagged with this
          // user. Visible in the "User" section of every event in Sentry UI.
          // Allows filtering events by specific users, searching by email, etc.
          Sentry.setUser({
            id: user.id,
            email: user.email,
            username: user.name,
            // Custom fields
            role: user.role,
          });

          // Tag the Sentry scope with the user role for easy filtering
          Sentry.setTag('user.role', user.role);
        },

        logout: () => {
          set({ user: null, token: null }, false, 'auth/logout');
          Sentry.setUser(null);
          Sentry.setTag('user.role', 'anonymous');
        },

        setLoading: (loading) => set({ isLoading: loading }, false, 'auth/setLoading'),
      }),
      {
        name: 'auth-storage', // localStorage key
        storage: createJSONStorage(() => localStorage),
        partialize: (state) => ({ user: state.user, token: state.token }),
        onRehydrateStorage: () => (state) => {
          if (state?.user) {
            Sentry.setUser({ id: state.user.id, email: state.user.email, username: state.user.name });
            Sentry.setTag('user.role', state.user.role);
          }
        },
      },
    ),
    { name: 'AuthStore' },
  ),
);
