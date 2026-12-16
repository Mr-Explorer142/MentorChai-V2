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

export interface VideoCallToken {
  app_id: string
  channel: string
  uid: number
  token: string
  expires_in: number
  is_mentor: boolean
}

/** POST /sessions/{id}/video/token — paid participants only (403 unpaid). */
export async function fetchVideoToken(id: number): Promise<VideoCallToken> {
  const { data } = await apiClient.post<{ data: VideoCallToken }>(`/sessions/${id}/video/token`)
  return data.data
}

/** POST /sessions/{id}/video/end — record "end this call" intent + broadcast. */
export async function endVideoSession(id: number): Promise<MentorshipSession> {
  const { data } = await apiClient.post<{ data: MentorshipSession }>(`/sessions/${id}/video/end`)
  return data.data
}

export interface LeaveVideoResult {
  session: MentorshipSession
  completed: boolean
}

/** POST /sessions/{id}/video/leave — idempotent per-side leave. */
export async function leaveVideoSession(id: number): Promise<LeaveVideoResult> {
  const { data } = await apiClient.post<{ data: MentorshipSession; completed: boolean }>(
    `/sessions/${id}/video/leave`,
  )
  return { session: data.data, completed: data.completed }
}

export interface SessionChatMessage {
  id: number
  user_id: number
  user_name?: string | null
  body: string
  created_at?: string | null
}

export async function fetchVideoMessages(id: number): Promise<SessionChatMessage[]> {
  const { data } = await apiClient.get<{ data: SessionChatMessage[] }>(`/sessions/${id}/video/messages`)
  return data.data
}

export async function sendVideoMessage(id: number, body: string): Promise<SessionChatMessage> {
  const { data } = await apiClient.post<{ data: SessionChatMessage }>(`/sessions/${id}/video/messages`, { body })
  return data.data
}

export async function submitReview(
  sessionId: number,
  rating: number,
  comment?: string,
): Promise<void> {
  await apiClient.post(`/sessions/${sessionId}/reviews`, {
    rating,
    ...(comment?.trim() ? { comment: comment.trim() } : {}),
  })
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
