import { create } from "zustand"
import { persist } from "zustand/middleware"

export type ThemePreference = "light" | "dark" | "system"

interface ThemeState {
  theme: ThemePreference
  setTheme: (theme: ThemePreference) => void
}

export function resolveIsDark(preference: ThemePreference): boolean {
  if (preference === "dark") {
    return true
  }
  if (preference === "light") {
    return false
  }
  return window.matchMedia("(prefers-color-scheme: dark)").matches
}

export function applyTheme(preference: ThemePreference): void {
  const isDark = resolveIsDark(preference)
  document.documentElement.classList.toggle("dark", isDark)
  document.documentElement.style.colorScheme = isDark ? "dark" : "light"
}

export const useThemeStore = create<ThemeState>()(
  persist(
    (set) => ({
      theme: "system",
      setTheme: (theme) => {
        applyTheme(theme)
        set({ theme })
      },
    }),
    {
      name: "mentorchai-theme",
      onRehydrateStorage: () => (state) => {
        if (state) {
          applyTheme(state.theme)
        }
      },
    },
  ),
)
