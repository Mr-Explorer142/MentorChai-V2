import { zodResolver } from "@hookform/resolvers/zod"
import { useQuery } from "@tanstack/react-query"
import { CreditCard, Globe, Info, Landmark, Loader2 } from "lucide-react"
import { useState } from "react"
import { useForm } from "react-hook-form"
import { toast } from "sonner"

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form"
import { Separator } from "@/components/ui/separator"
import { educationLevelLabel } from "@/features/profile/api"
import { getApiErrorMessage } from "@/lib/api-client"
import { cn, formatPrice, formatUsdAmount, getInitials } from "@/lib/utils"
import { useAuthStore } from "@/stores/auth-store"
import type { User } from "@/types/api"

import { fetchExchangeRate, initiateBooking, verifyPaddlePayment, type PaymentGateway } from "./api"
import { openPaddleCheckout } from "./paddle"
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
      variant={selected ? "default" : "outline"}
      size="sm"
      aria-pressed={selected}
      onClick={onClick}
      className={cn(!selected && "font-normal")}
    >
      {children}
    </Button>
  )
}

/**
 * Instant booking form: topics come from the mentor's expertise list,
 * durations run 30 min – 3 hours, and the total is hours × hourly rate.
 * The student picks SSLCommerz (BDT redirect) or Paddle (USD overlay,
 * converted at the live Frankfurter rate) as the payment gateway.
 */
export function BookingForm({ mentor }: { mentor: User }) {
  const student = useAuthStore((state) => state.user)
  const profile = mentor.profile ?? mentor.mentor_profile
  const hourlyRate = profile?.hourly_rate ?? 0
  const topics = profile?.expertise ?? []
  const [isPaying, setIsPaying] = useState(false)
  const [gateway, setGateway] = useState<PaymentGateway>("sslcommerz")

  const exchangeRateQuery = useQuery({
    queryKey: ["paddle-exchange-rate"],
    queryFn: fetchExchangeRate,
    enabled: gateway === "paddle",
    staleTime: 5 * 60 * 1000,
    retry: false,
  })

  const form = useForm<BookingFormValues>({
    resolver: zodResolver(bookingSchema),
    defaultValues: { topic: "", duration_minutes: 60 },
  })

  const selectedTopic = form.watch("topic")
  const durationMinutes = form.watch("duration_minutes")
  const hours = durationMinutes / 60
  const total = hourlyRate * hours
  const rateInfo = exchangeRateQuery.data
  const estimatedUsd = rateInfo ? total * rateInfo.rate : null

  if (!student || student.role !== "student") {
    return (
      <Card className="mt-6">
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
      <Card className="mt-6">
        <CardContent className="py-8 text-center">
          <p className="font-medium">This is your own profile.</p>
          <p className="mt-1 text-sm text-muted-foreground">You can&apos;t book a session with yourself.</p>
        </CardContent>
      </Card>
    )
  }

  const studentProfile = student.student_profile

  async function onSubmit(values: BookingFormValues) {
    setIsPaying(true)
    try {
      const booking = await initiateBooking(mentor.id, values, gateway)

      if (booking.gateway === "paddle") {
        if (!booking.transactionId) {
          throw new Error("Paddle did not return a checkout transaction. Please try again.")
        }
        toast.success("Booking created — opening secure Paddle checkout…")
        await openPaddleCheckout(booking.transactionId, {
          onCompleted: (completedTransactionId) => {
            void (async () => {
              try {
                await verifyPaddlePayment(booking.session.id, completedTransactionId)
                toast.success("Payment confirmed — your session is booked!")
                window.location.assign(`/dashboard?payment=success&session=${booking.session.id}`)
              } catch (error) {
                setIsPaying(false)
                toast.error(
                  getApiErrorMessage(error, "Payment completed but could not be verified yet. Check your dashboard shortly."),
                )
              }
            })()
          },
          onClose: () => setIsPaying(false),
        })
      } else if (booking.paymentUrl) {
        toast.success("Booking created — redirecting to secure payment…")
        window.location.assign(booking.paymentUrl)
      }
    } catch (error) {
      setIsPaying(false)
      toast.error(getApiErrorMessage(error, "Could not start payment. Please try again."))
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
            <CardDescription>Instant session — starts as soon as payment succeeds.</CardDescription>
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

            <Separator />

            <dl className="space-y-1.5 text-sm" aria-live="polite">
              <div className="flex justify-between">
                <dt className="text-muted-foreground">Mentor rate</dt>
                <dd>{formatPrice(hourlyRate)} /hour</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-muted-foreground">Duration</dt>
                <dd>
                  {hours} {hours === 1 ? "hour" : "hours"} ({durationMinutes} min)
                </dd>
              </div>
              <div className="flex justify-between text-base font-semibold">
                <dt>Total to pay</dt>
                <dd className="text-primary">{formatPrice(total)}</dd>
              </div>
              {gateway === "paddle" && (
                <div className="flex justify-between">
                  <dt className="text-muted-foreground">Paddle charge (approx.)</dt>
                  <dd>
                    {estimatedUsd !== null ? (
                      <>
                        {formatUsdAmount(estimatedUsd)}
                        <span className="block text-right text-xs text-muted-foreground">
                          rate {rateInfo?.rate.toFixed(6)}
                          {rateInfo?.date ? ` · ${rateInfo.date}` : ""} · Frankfurter
                        </span>
                      </>
                    ) : (
                      "converted at checkout"
                    )}
                  </dd>
                </div>
              )}
            </dl>
          </CardContent>
        </Card>

        {/* Payment gateway selection */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Payment method</CardTitle>
            <CardDescription>Both gateways complete the same booking — pick whichever works for you.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid gap-3 sm:grid-cols-2" role="radiogroup" aria-label="Payment gateway">
              <Button
                type="button"
                variant={gateway === "sslcommerz" ? "default" : "outline"}
                className="h-auto flex-col items-start gap-1 py-3 text-left"
                aria-checked={gateway === "sslcommerz"}
                role="radio"
                onClick={() => setGateway("sslcommerz")}
              >
                <span className="flex items-center gap-2 font-semibold">
                  <Landmark className="size-4" aria-hidden /> SSLCommerz
                </span>
                <span className={cn("text-xs font-normal", gateway === "sslcommerz" ? "text-primary-foreground/80" : "text-muted-foreground")}>
                  BDT · bKash, Nagad &amp; cards
                </span>
              </Button>
              <Button
                type="button"
                variant={gateway === "paddle" ? "default" : "outline"}
                className="h-auto flex-col items-start gap-1 py-3 text-left"
                aria-checked={gateway === "paddle"}
                role="radio"
                onClick={() => setGateway("paddle")}
              >
                <span className="flex items-center gap-2 font-semibold">
                  <Globe className="size-4" aria-hidden /> Paddle
                </span>
                <span className={cn("text-xs font-normal", gateway === "paddle" ? "text-primary-foreground/80" : "text-muted-foreground")}>
                  USD · international cards (demo)
                </span>
              </Button>
            </div>

            <div className="flex gap-2 rounded-md border border-accent/40 bg-accent/10 px-3 py-2.5 text-sm">
              <Info className="mt-0.5 size-4 shrink-0 text-accent-foreground" aria-hidden />
              <p>
                <span className="font-medium">SSLCommerz not working?</span> If SSLCommerz isn&apos;t working for you,
                choose <span className="font-medium">Paddle</span> instead — both gateways complete the same booking.
                Paddle is included as a payment gateway demonstration and charges in USD at the live exchange rate.
                {gateway === "paddle" && (
                  <>
                    {" "}
                    Sandbox demo: use test card <span className="font-mono">4242 4242 4242 4242</span>.
                  </>
                )}
              </p>
            </div>
          </CardContent>
        </Card>

        <Button
          type="submit"
          disabled={isPaying || topics.length === 0}
          className="w-full bg-accent text-accent-foreground hover:bg-accent/90"
        >
          {isPaying ? <Loader2 className="animate-spin" aria-hidden /> : <CreditCard aria-hidden />}
          {isPaying
            ? gateway === "paddle"
              ? "Completing payment…"
              : "Redirecting to payment…"
            : gateway === "paddle"
              ? `Pay with Paddle · ${estimatedUsd !== null ? formatUsdAmount(estimatedUsd) : formatPrice(total)}`
              : `Pay Now · ${formatPrice(total)}`}
        </Button>
        <p className="text-center text-xs text-muted-foreground">
          {gateway === "paddle"
            ? "You'll complete payment in the secure Paddle checkout overlay. Sandbox demo — no real charge."
            : "You'll be redirected to SSLCommerz to complete payment securely."}
        </p>
      </form>
    </Form>
  )
}
