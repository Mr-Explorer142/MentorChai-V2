import { useQuery, useQueryClient } from "@tanstack/react-query"
import { CalendarClock, CreditCard, Globe, Landmark, Loader2, Timer, Video, X } from "lucide-react"
import { useState } from "react"
import { Link, useNavigate } from "react-router-dom"
import { toast } from "sonner"

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { fetchExchangeRate, type PaymentGateway } from "@/features/booking/api"
import { usePaySession } from "@/features/booking/usePaySession"
import { notificationsQueryKey } from "@/features/notifications/api"
import { getApiErrorMessage } from "@/lib/api-client"
import { formatPrice, formatUsdAmount, getInitials, cn } from "@/lib/utils"
import { useAuthStore } from "@/stores/auth-store"
import type { MentorshipSession } from "@/types/api"

import { respondToSession } from "./api"

/**
 * The dedicated action buttons for a session, shared verbatim by the
 * dashboard rows and the notification panel so both always agree:
 * - mentor + pending_approval        → Accept / Reject
 * - student + accepted but unpaid    → Pay Now (gateway picker)
 * - either side + paid + scheduled   → Join Session
 * Everything else renders nothing (status/payment badges live elsewhere).
 */
export function SessionActions({
  session,
  className,
}: {
  session: MentorshipSession
  className?: string
}) {
  const user = useAuthStore((state) => state.user)
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const [responding, setResponding] = useState<"accept" | "reject" | null>(null)

  const [payDialogOpen, setPayDialogOpen] = useState(false)

  const invalidate = () => {
    void queryClient.invalidateQueries({ queryKey: ["sessions", "mine"] })
    void queryClient.invalidateQueries({ queryKey: notificationsQueryKey })
    void queryClient.invalidateQueries({ queryKey: ["dashboard-stats"] })
  }

  const { payingIds, pay } = usePaySession(invalidate)
  const paying = payingIds.includes(session.id)

  const exchangeRateQuery = useQuery({
    queryKey: ["paddle-exchange-rate"],
    queryFn: fetchExchangeRate,
    enabled: payDialogOpen,
    staleTime: 5 * 60 * 1000,
    retry: false,
  })

  if (!user) {
    return null
  }

  async function handleRespond(action: "accept" | "reject") {
    setResponding(action)
    try {
      await respondToSession(session.id, action)
      toast.success(action === "accept" ? "Session accepted — the student can now pay." : "Session request rejected.")
      invalidate()
    } catch (error) {
      toast.error(getApiErrorMessage(error, "Could not update this request. Please try again."))
    } finally {
      setResponding(null)
    }
  }

  function handleJoin() {
    // No status PATCH here: the video token endpoint flips
    // scheduled -> live server-side, so joining can't fail (or
    // resurrect) because of a stray broadcast/status call.
    navigate(`/sessions/${session.id}/video`)
  }

  // Mentor deciding on a fresh request.
  if (user.role === "mentor" && session.status === "pending_approval") {
    return (
      <div className={cn("flex flex-wrap items-center gap-2", className)}>
        <Button
          size="sm"
           variant="accent"
          disabled={responding !== null}
          onClick={() => void handleRespond("accept")}
        >
          {responding === "accept" ? <Loader2 className="animate-spin" aria-hidden /> : null}
          Accept
        </Button>
        <Button
          size="sm"
          variant="outline"
          className="border-destructive/40 text-destructive hover:bg-destructive/10 hover:text-destructive"
          disabled={responding !== null}
          onClick={() => void handleRespond("reject")}
        >
          {responding === "reject" ? <Loader2 className="animate-spin" aria-hidden /> : <X aria-hidden />}
          Reject
        </Button>
      </div>
    )
  }

  // Paid session: either side can join — unless they already left
  // the call (then they're just waiting for the other side to leave
  // so the session completes; no Join button resurrection).
  const ownLeftAt =
    user.role === "mentor" ? session.mentor_left_at : session.student_left_at
  if (
    session.payment_status === "paid" &&
    (session.status === "scheduled" || session.status === "live") &&
    ownLeftAt
  ) {
    return (
      <span className="text-xs text-muted-foreground">Waiting for the other participant to leave…</span>
    )
  }
  if (
    session.payment_status === "paid" &&
    (session.status === "scheduled" || session.status === "live")
  ) {
    return (
      <div className={cn("flex flex-wrap items-center gap-2", className)}>
        <Button
          size="sm"
           variant="accent"
          onClick={() => handleJoin()}
        >
          <Video aria-hidden /> Join Session
        </Button>
      </div>
    )
  }

  // Student paying for an accepted session.
  if (
    user.role === "student" &&
    session.status === "scheduled" &&
    session.payment_status !== "paid"
  ) {
    const usd = exchangeRateQuery.data ? session.price * exchangeRateQuery.data.rate : null

    async function handlePay(gateway: PaymentGateway) {
      setPayDialogOpen(false)
      await pay(session, gateway)
    }

    return (
      <div className={cn("flex flex-wrap items-center gap-2", className)}>
        <Button
          size="sm"
           variant="accent"
          disabled={paying}
          onClick={() => setPayDialogOpen(true)}
        >
          {paying ? <Loader2 className="animate-spin" aria-hidden /> : <CreditCard aria-hidden />}
          Pay Now · {formatPrice(session.price)}
        </Button>
        <Dialog open={payDialogOpen} onOpenChange={setPayDialogOpen}>
          {/* z-[60]: stacks above the notifications modal when opened from it. */}
          <DialogContent className="z-[60] sm:max-w-lg">
            <DialogHeader>
              <DialogTitle>Pay for “{session.title}”</DialogTitle>
              <DialogDescription>
                Review the full session details, then choose a payment method to confirm —{" "}
                {formatPrice(session.price)}.
              </DialogDescription>
            </DialogHeader>

            {session.mentor && (
              <div className="flex items-center gap-3 rounded-xl border border-border bg-secondary/60 p-3 ring-1 ring-primary/10">
                <Avatar className="size-11 shrink-0">
                  {(session.mentor.mentor_profile?.avatar_url ?? session.mentor.profile?.avatar_url) && (
                    <AvatarImage
                      src={
                        session.mentor.mentor_profile?.avatar_url ?? session.mentor.profile?.avatar_url ?? undefined
                      }
                      alt={session.mentor.name}
                    />
                  )}
                  <AvatarFallback className="bg-primary text-sm font-bold text-primary-foreground">
                    {getInitials(session.mentor.name)}
                  </AvatarFallback>
                </Avatar>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold">
                    <Link
                      to={`/mentors/${session.mentor.id}`}
                      className="text-primary underline-offset-4 hover:underline"
                    >
                      {session.mentor.name}
                    </Link>
                  </p>
                  {(session.mentor.mentor_profile?.headline ?? session.mentor.profile?.headline) && (
                    <p className="truncate text-xs text-muted-foreground">
                      {session.mentor.mentor_profile?.headline ?? session.mentor.profile?.headline}
                    </p>
                  )}
                </div>
                <Badge variant="secondary" className="shrink-0 capitalize">
                  {session.status.replaceAll("_", " ")}
                </Badge>
              </div>
            )}

            <dl className="grid grid-cols-1 gap-x-4 gap-y-3 text-sm min-[480px]:grid-cols-2">
              <div>
                <dt className="flex items-center gap-1.5 text-xs text-muted-foreground">
                  <CalendarClock className="size-3.5" aria-hidden /> Date &amp; time
                </dt>
                <dd className="mt-0.5 font-medium">
                  {new Date(session.scheduled_at).toLocaleString(undefined, {
                    dateStyle: "medium",
                    timeStyle: "short",
                  })}
                </dd>
              </div>
              <div>
                <dt className="flex items-center gap-1.5 text-xs text-muted-foreground">
                  <Timer className="size-3.5" aria-hidden /> Duration
                </dt>
                <dd className="mt-0.5 font-medium">{session.duration_minutes} minutes</dd>
              </div>
              {(session.mentor?.mentor_profile?.hourly_rate ?? session.mentor?.profile?.hourly_rate) != null && (
                <>
                  <div>
                    <dt className="text-xs text-muted-foreground">Mentor rate</dt>
                    <dd className="mt-0.5 font-medium">
                      {formatPrice(
                        session.mentor?.mentor_profile?.hourly_rate ?? session.mentor?.profile?.hourly_rate ?? 0,
                      )}
                      /hour
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs text-muted-foreground">Price breakdown</dt>
                    <dd className="mt-0.5 font-medium">
                      {formatPrice(
                        session.mentor?.mentor_profile?.hourly_rate ?? session.mentor?.profile?.hourly_rate ?? 0,
                      )}{" "}
                      × {(session.duration_minutes / 60).toLocaleString()}h
                    </dd>
                  </div>
                </>
              )}
              <div>
                <dt className="text-xs text-muted-foreground">Payment status</dt>
                <dd className="mt-0.5">
                  <Badge variant="outline">{session.payment_status ?? "pending"}</Badge>
                </dd>
              </div>
              <div>
                <dt className="text-xs text-muted-foreground">Total to pay</dt>
                <dd className="mt-0.5 text-base font-bold text-primary">{formatPrice(session.price)}</dd>
              </div>
            </dl>
            <div className="grid gap-3 sm:grid-cols-2">
              <Button
                type="button"
                variant="outline"
                className="h-auto flex-col items-start gap-1 rounded-xl px-4 py-3.5 text-left transition-colors hover:border-primary/50 hover:bg-secondary"
                onClick={() => void handlePay("sslcommerz")}
              >
                <span className="flex items-center gap-2 font-semibold">
                  <Landmark className="size-4" aria-hidden /> SSLCommerz
                </span>
                <span className="text-xs font-normal text-muted-foreground">
                  {formatPrice(session.price)} BDT · bKash, Nagad & cards
                </span>
              </Button>
              <Button
                type="button"
                variant="outline"
                className="h-auto flex-col items-start gap-1 rounded-xl px-4 py-3.5 text-left transition-colors hover:border-primary/50 hover:bg-secondary"
                onClick={() => void handlePay("paddle")}
              >
                <span className="flex items-center gap-2 font-semibold">
                  <Globe className="size-4" aria-hidden /> Paddle
                </span>
                <span className="text-xs font-normal text-muted-foreground">
                  {usd !== null ? `${formatUsdAmount(usd)} USD (demo)` : "USD · international cards (demo)"}
                </span>
              </Button>
            </div>
            <p className="text-xs text-muted-foreground">
              SSLCommerz not working? Choose Paddle instead — both gateways complete the same booking.
            </p>
          </DialogContent>
        </Dialog>
      </div>
    )
  }

  return null
}
