import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export const useThemeStore = create(
  persist(
    (set) => ({
      // Theme state
      mode: 'dark', // 'dark' or 'light'
      
      // Actions
      toggleTheme: () => set((state) => ({
        mode: state.mode === 'dark' ? 'light' : 'dark'
      })),
      
      setTheme: (mode) => set({ mode }),
    }),
    {
      name: 'theme-store',
    }
  )
);