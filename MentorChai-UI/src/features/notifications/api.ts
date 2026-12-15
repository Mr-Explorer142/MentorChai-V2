import { useQuery } from "@tanstack/react-query"

import { apiClient } from "@/lib/api-client"
import { useAuthStore } from "@/stores/auth-store"
import type { AppNotification } from "@/types/api"

export const notificationsQueryKey = ["notifications", "mine"] as const

interface NotificationsResponse {
  data: AppNotification[]
  unread_count: number
}

export async function fetchNotifications(): Promise<NotificationsResponse> {
  const { data } = await apiClient.get<NotificationsResponse>("/notifications")
  return data
}

export async function markNotificationRead(id: string): Promise<AppNotification> {
  const { data } = await apiClient.patch<{ data: AppNotification }>(`/notifications/${id}/read`)
  return data.data
}

export async function markAllNotificationsRead(): Promise<void> {
  await apiClient.post("/notifications/read-all")
}

export function useNotifications() {
  const token = useAuthStore((state) => state.token)
  return useQuery({
    queryKey: notificationsQueryKey,
    queryFn: fetchNotifications,
    enabled: Boolean(token),
    staleTime: 10_000,
    // Polling fallback: keeps the badge/panel correct even when Reverb
    // is down or the WebSocket drops; Echo makes updates instant.
    refetchInterval: 30_000,
  })
}
