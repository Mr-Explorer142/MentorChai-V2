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

export async function respondToSession(
  id: number,
  action: "accept" | "reject",
): Promise<MentorshipSession> {
  const { data } = await apiClient.post<{ data: MentorshipSession }>(`/sessions/${id}/respond`, { action })
  return data.data
}

export interface PaySessionResult {
  session: MentorshipSession
  gateway: "sslcommerz" | "paddle"
  paymentUrl?: string
  transactionId?: string
}

/** POST /sessions/{id}/pay — student pays for an accepted session. */
export async function payForSession(
  id: number,
  gateway: "sslcommerz" | "paddle",
): Promise<PaySessionResult> {
  const { data } = await apiClient.post<{
    data: MentorshipSession
    gateway: "sslcommerz" | "paddle"
    payment_url?: string
    transaction_id?: string
  }>(`/sessions/${id}/pay`, { gateway })
  return {
    session: data.data,
    gateway: data.gateway,
    paymentUrl: data.payment_url,
    transactionId: data.transaction_id,
  }
}

export function useMySessions() {
  const token = useAuthStore((state) => state.token)
  return useQuery({
    queryKey: ["sessions", "mine"],
    queryFn: fetchMySessions,
    enabled: Boolean(token),
    staleTime: 30_000,
    // Keeps the dashboard + notification actions fresh on the other
    // side when Reverb is unavailable (Echo invalidates instantly).
    refetchInterval: 30_000,
  })
}
