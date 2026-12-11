import { useQuery } from "@tanstack/react-query"

import { apiClient } from "@/lib/api-client"
import { useAuthStore } from "@/stores/auth-store"
import type { MentorshipSession, PaginatedResponse } from "@/types/api"

export async function fetchMySessions(): Promise<MentorshipSession[]> {
  const { data } = await apiClient.get<PaginatedResponse<MentorshipSession>>("/sessions")
  return data.data
}

export async function fetchSession(id: string): Promise<MentorshipSession> {
  const { data } = await apiClient.get<{ data: MentorshipSession }>(`/sessions/${id}`)
  return data.data
}

export async function updateSessionStatus(id: number, status: MentorshipSession["status"]): Promise<MentorshipSession> {
  const { data } = await apiClient.patch<{ data: MentorshipSession }>(`/sessions/${id}/status`, { status })
  return data.data
}

export function useMySessions() {
  const token = useAuthStore((state) => state.token)
  return useQuery({
    queryKey: ["sessions", "mine"],
    queryFn: fetchMySessions,
    enabled: Boolean(token),
    staleTime: 30_000,
  })
}
