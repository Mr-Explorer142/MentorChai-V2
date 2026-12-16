import { apiClient } from "@/lib/api-client"
import type { MentorshipSession } from "@/types/api"

import type { BookingFormValues } from "./schemas"

export type PaymentGateway = "sslcommerz" | "paddle"

interface BookingResponse {
  data: MentorshipSession
}

/**
 * POST /mentors/{id}/book — creates a `pending_approval` session request
 * and notifies the mentor. No payment happens here: the student pays
 * later, from Pay Now, after the mentor accepts.
 */
export async function initiateBooking(
  mentorId: number,
  values: BookingFormValues,
): Promise<{ session: MentorshipSession }> {
  const note = values.student_note?.trim()
  const { data } = await apiClient.post<BookingResponse>(`/mentors/${mentorId}/book`, {
    topic: values.topic,
    duration_minutes: values.duration_minutes,
    ...(note ? { student_note: note } : {}),
  })
  return { session: data.data }
}

export interface ExchangeRate {
  base: string
  quote: string
  rate: number
  date: string | null
  source: string
}

/** GET /payments/paddle/exchange-rate — cached live BDT→USD rate (Frankfurter). */
export async function fetchExchangeRate(): Promise<ExchangeRate> {
  const { data } = await apiClient.get<{ data: ExchangeRate }>("/payments/paddle/exchange-rate")
  return data.data
}

/**
 * POST /payments/paddle/verify — server re-fetches the transaction from
 * Paddle and only then marks the session paid. Called after the overlay
 * checkout completes; the frontend event alone is never trusted.
 */
export async function verifyPaddlePayment(sessionId: number, transactionId: string): Promise<MentorshipSession> {
  const { data } = await apiClient.post<{ data: MentorshipSession }>("/payments/paddle/verify", {
    session_id: sessionId,
    transaction_id: transactionId,
  })
  return data.data
}
