import { apiClient } from "@/lib/api-client"
import type { MentorshipSession } from "@/types/api"

import type { BookingFormValues } from "./schemas"

export interface BookingInitiated {
  session: MentorshipSession
  paymentUrl: string
}

/**
 * POST /mentors/{id}/book — creates a pending-payment session and returns
 * the SSLCommerz payment URL the browser should be redirected to.
 */
export async function initiateBooking(mentorId: number, values: BookingFormValues): Promise<BookingInitiated> {
  const { data } = await apiClient.post<{ data: MentorshipSession; payment_url: string }>(
    `/mentors/${mentorId}/book`,
    { topic: values.topic, duration_minutes: values.duration_minutes },
  )
  return { session: data.data, paymentUrl: data.payment_url }
}
