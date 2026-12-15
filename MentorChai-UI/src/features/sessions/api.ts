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
    // Fast polling while anything is awaiting an action or a payment
    // confirmation; slow polling otherwise. (Echo invalidates
    // instantly when Reverb is connected.)
    refetchInterval: (query) => {
      const sessions = query.state.data
      const hasPendingWork = sessions?.some(
        (s) =>
          s.status === "pending_approval" ||
          (s.status === "scheduled" && s.payment_status !== "paid"),
      )
      return hasPendingWork ? 5_000 : 30_000
    },
  })
}
