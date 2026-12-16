import { z } from "zod"

/** Instant bookings: 30 minutes minimum, 3 hours maximum, in 30-min steps. */
export const DURATION_OPTIONS = [
  { minutes: 30, label: "30 min" },
  { minutes: 60, label: "1 hour" },
  { minutes: 90, label: "1.5 hours" },
  { minutes: 120, label: "2 hours" },
  { minutes: 150, label: "2.5 hours" },
  { minutes: 180, label: "3 hours" },
] as const

export const bookingSchema = z.object({
  topic: z.string().min(1, "Please pick a session topic"),
  duration_minutes: z.union([z.literal(30), z.literal(60), z.literal(90), z.literal(120), z.literal(150), z.literal(180)]),
  student_note: z.string().trim().max(1000, "Please keep your note under 1000 characters").optional(),
})

export type BookingFormValues = z.infer<typeof bookingSchema>
