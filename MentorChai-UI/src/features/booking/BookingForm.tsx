import { zodResolver } from "@hookform/resolvers/zod"
import { Loader2, Send } from "lucide-react"
import { useState } from "react"
import { useForm } from "react-hook-form"
import { useNavigate } from "react-router-dom"
import { toast } from "sonner"

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Form, FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form"
import { Separator } from "@/components/ui/separator"
import { educationLevelLabel } from "@/features/profile/api"
import { getApiErrorMessage } from "@/lib/api-client"
import { cn, formatPrice, getInitials } from "@/lib/utils"
import { useAuthStore } from "@/stores/auth-store"
import type { User } from "@/types/api"

import { initiateBooking } from "./api"
import { bookingSchema, DURATION_OPTIONS, type BookingFormValues } from "./schemas"

function Chip({
  selected,
  onClick,
  children,
}: {
  selected: boolean
  onClick: () => void
  children: React.ReactNode
}) {
  return (
    <Button
      type="button"
      variant={selected ? "accent" : "outline"}
      size="sm"
      aria-pressed={selected}
      onClick={onClick}
      className={cn(
        "min-h-9 px-3.5",
        !selected && "font-normal hover:border-primary/40",
        selected && "ring-2 ring-accent/40 ring-offset-1 ring-offset-background",
      )}
    >
      {children}
    </Button>
  )
}

/**
 * Session request form: topics come from the mentor's expertise list,
 * durations run 30 min – 3 hours, and the total is hours × hourly rate.
 * Submitting creates a pending-approval request and notifies the
 * mentor — payment happens later via Pay Now once they accept.
 */
export function BookingForm({ mentor }: { mentor: User }) {
  const student = useAuthStore((state) => state.user)
  const navigate = useNavigate()
  const profile = mentor.profile ?? mentor.mentor_profile
  const hourlyRate = profile?.hourly_rate ?? 0
  const topics = profile?.expertise ?? []
  const [isSubmitting, setIsSubmitting] = useState(false)

  const form = useForm<BookingFormValues>({
    resolver: zodResolver(bookingSchema),
    defaultValues: { topic: "", duration_minutes: 60, student_note: "" },
  })

  const selectedTopic = form.watch("topic")
  const durationMinutes = form.watch("duration_minutes")
  const hours = durationMinutes / 60
  const total = hourlyRate * hours

  if (!student || student.role !== "student") {
    return (
      <Card>
        <CardContent className="py-8 text-center">
          <p className="font-medium">Only students can book a session.</p>
          <p className="mt-1 text-sm text-muted-foreground">
            Sign in with a student account to book {mentor.name.split(" ")[0]}.
          </p>
        </CardContent>
      </Card>
    )
  }

  if (student.id === mentor.id) {
    return (
      <Card>
        <CardContent className="py-8 text-center">
          <p className="font-medium">This is your own profile.</p>
          <p className="mt-1 text-sm text-muted-foreground">You can&apos;t book a session with yourself.</p>
        </CardContent>
      </Card>
    )
  }

  const studentProfile = student.student_profile

  async function onSubmit(values: BookingFormValues) {
    setIsSubmitting(true)
    try {
      await initiateBooking(mentor.id, values)
      toast.success("Request sent! You'll be notified as soon as the mentor responds.")
      navigate("/dashboard")
    } catch (error) {
      setIsSubmitting(false)
      toast.error(getApiErrorMessage(error, "Could not send your request. Please try again."))
    }
  }

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} noValidate className="space-y-6">
        {/* Student details (read-only) */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Student details</CardTitle>
            <CardDescription>Your account details for this session.</CardDescription>
          </CardHeader>
          <CardContent className="flex flex-wrap items-center gap-4">
            <Avatar className="size-12 shrink-0">
              {studentProfile?.avatar_url && <AvatarImage src={studentProfile.avatar_url} alt={student.name} />}
              <AvatarFallback className="bg-primary font-bold text-primary-foreground">
                {getInitials(student.name)}
              </AvatarFallback>
            </Avatar>
            <div className="min-w-0 flex-1">
              <p className="truncate font-semibold">{student.name}</p>
              <p className="truncate text-sm text-muted-foreground">{student.email}</p>
              <div className="mt-1.5 flex flex-wrap gap-1.5">
                {studentProfile?.institution_name && <Badge variant="secondary">{studentProfile.institution_name}</Badge>}
                {studentProfile?.current_education_level && (
                  <Badge variant="outline">{educationLevelLabel(studentProfile.current_education_level)}</Badge>
                )}
              </div>
              {studentProfile?.learning_goals && (
                <p className="mt-2 text-sm text-muted-foreground">Goal: {studentProfile.learning_goals}</p>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Session details */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Session details</CardTitle>
            <CardDescription>Your mentor reviews this request before you pay.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <FormField
              control={form.control}
              name="topic"
              render={() => (
                <FormItem>
                  <FormLabel>Session topic</FormLabel>
                  {topics.length > 0 ? (
                    <FormControl>
                      <div className="flex flex-wrap gap-2">
                        {topics.map((topic) => (
                          <Chip key={topic} selected={selectedTopic === topic} onClick={() => form.setValue("topic", topic, { shouldValidate: true })}>
                            {topic}
                          </Chip>
                        ))}
                      </div>
                    </FormControl>
                  ) : (
                    <p className="text-sm text-muted-foreground">This mentor hasn&apos;t listed topics yet.</p>
                  )}
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="duration_minutes"
              render={() => (
                <FormItem>
                  <FormLabel>Session duration</FormLabel>
                  <FormControl>
                    <div className="flex flex-wrap gap-2">
                      {DURATION_OPTIONS.map((option) => (
                        <Chip
                          key={option.minutes}
                          selected={durationMinutes === option.minutes}
                          onClick={() => form.setValue("duration_minutes", option.minutes, { shouldValidate: true })}
                        >
                          {option.label}
                        </Chip>
                      ))}
                    </div>
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="student_note"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Note for mentor (optional)</FormLabel>
                  <FormControl>
                    <textarea
                      rows={3}
                      maxLength={1000}
                      placeholder="Any questions or specific topics you'd like to cover in this session…"
                      aria-label="Note for mentor (optional)"
                      className="w-full rounded-lg border border-input bg-background/60 px-3 py-2 text-sm shadow-xs placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
                      {...field}
                    />
                  </FormControl>
                  <FormDescription>
                    The mentor reads this before accepting or rejecting your request — up to
                    1000 characters.
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />

            <Separator />

            <dl className="space-y-2 rounded-xl bg-secondary/60 px-4 py-3.5 text-sm ring-1 ring-border/60" aria-live="polite">
              <div className="flex justify-between gap-3">
                <dt className="text-muted-foreground">Mentor rate</dt>
                <dd className="tabular-nums">{formatPrice(hourlyRate)} /hour</dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-muted-foreground">Duration</dt>
                <dd className="tabular-nums">
                  {hours} {hours === 1 ? "hour" : "hours"} ({durationMinutes} min)
                </dd>
              </div>
              <div className="flex justify-between gap-3 border-t border-border/70 pt-2 text-base font-semibold">
                <dt>Total after acceptance</dt>
                <dd className="text-primary tabular-nums">{formatPrice(total)}</dd>
              </div>
            </dl>
          </CardContent>
        </Card>

        <div className="sticky bottom-3 z-10 rounded-xl border border-border bg-popover/95 p-3 shadow-lg backdrop-blur-sm sm:static sm:border-0 sm:bg-transparent sm:p-0 sm:shadow-none sm:backdrop-blur-none">
          <Button
            type="submit"
            disabled={isSubmitting || topics.length === 0}
            variant="accent"
            size="lg"
            className="w-full"
          >
            {isSubmitting ? <Loader2 className="animate-spin" aria-hidden /> : <Send aria-hidden />}
            {isSubmitting ? "Sending request…" : `Request session · ${formatPrice(total)}`}
          </Button>
          <p className="mt-2.5 text-center text-xs text-muted-foreground">
            No payment yet — you&apos;ll pay from your dashboard once the mentor accepts your request.
          </p>
        </div>
      </form>
    </Form>
  )
}
