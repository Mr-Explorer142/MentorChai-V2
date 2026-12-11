import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { useEffect, type ReactNode } from "react"

import { Toaster } from "@/components/ui/sonner"
import { sendPresence } from "@/features/profile/api"
import { useAuthStore } from "@/stores/auth-store"
import { applyTheme, useThemeStore } from "@/stores/theme-store"

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
})

function ThemeEffect() {
  const theme = useThemeStore((state) => state.theme)

  useEffect(() => {
    applyTheme(theme)
    if (theme !== "system") {
      return
    }
    const media = window.matchMedia("(prefers-color-scheme: dark)")
    const listener = () => applyTheme("system")
    media.addEventListener("change", listener)
    return () => media.removeEventListener("change", listener)
  }, [theme])

  return null
}

/** Pings presence every 60s while logged in so "Online" stays accurate. */
function PresenceHeartbeat() {
  const token = useAuthStore((state) => state.token)

  useEffect(() => {
    if (!token) {
      return
    }
    void sendPresence().catch(() => undefined)
    const interval = window.setInterval(() => {
      void sendPresence().catch(() => undefined)
    }, 60_000)
    return () => window.clearInterval(interval)
  }, [token])

  return null
}

export function Providers({ children }: { children: ReactNode }) {
  return (
    <QueryClientProvider client={queryClient}>
      <ThemeEffect />
      <PresenceHeartbeat />
      {children}
      <Toaster position="top-center" richColors closeButton />
    </QueryClientProvider>
  )
}
