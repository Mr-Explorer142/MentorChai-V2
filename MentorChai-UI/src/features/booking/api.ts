import { apiClient } from "@/lib/api-client"
import type { MentorshipSession } from "@/types/api"

import type { BookingFormValues } from "./schemas"

export type PaymentGateway = "sslcommerz" | "paddle"

export interface BookingInitiated {
  session: MentorshipSession
  gateway: PaymentGateway
  /** SSLCommerz only: redirect the browser here to pay. */
  paymentUrl?: string
  /** Paddle only: open the checkout overlay for this transaction. */
  transactionId?: string
  paddleAmountCents?: number
}

interface BookingResponse {
  data: MentorshipSession
  gateway: PaymentGateway
  payment_url?: string
  transaction_id?: string
  paddle_amount_cents?: number
}

/**
 * POST /mentors/{id}/book — creates a pending-payment session and returns
 * the chosen gateway's payment hand-off (SSLCommerz URL or Paddle
 * transaction id for the overlay checkout).
 */
export async function initiateBooking(
  mentorId: number,
  values: BookingFormValues,
  gateway: PaymentGateway = "sslcommerz",
): Promise<BookingInitiated> {
  const { data } = await apiClient.post<BookingResponse>(`/mentors/${mentorId}/book`, {
    topic: values.topic,
    duration_minutes: values.duration_minutes,
    gateway,
  })
  return {
    session: data.data,
    gateway: data.gateway,
    paymentUrl: data.payment_url,
    transactionId: data.transaction_id,
    paddleAmountCents: data.paddle_amount_cents,
  }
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
