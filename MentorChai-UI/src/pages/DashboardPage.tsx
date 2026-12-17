import { useQuery, useQueryClient } from "@tanstack/react-query"
import {
  BadgeCheck,
  Ban,
  CalendarClock,
  CheckCircle2,
  Clock3,
  GraduationCap,
  Sigma,
  Star,
  TrendingUp,
  Wallet,
  XCircle,
  type LucideIcon,
} from "lucide-react"
import { useEffect } from "react"
import { Link, useSearchParams } from "react-router-dom"
import { toast } from "sonner"

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { fetchDashboardStats } from "@/features/profile/api"
import { SessionActions } from "@/features/sessions/SessionActions"
import { fetchSession, useMySessions } from "@/features/sessions/api"
import { StatsCharts } from "@/features/sessions/StatsCharts"
import { formatPrice, getInitials } from "@/lib/utils"
import { useAuthStore } from "@/stores/auth-store"
import type { SessionStatus } from "@/types/api"

const statusStyles: Record<SessionStatus, string> = {
  pending_approval: "bg-accent/15 text-foreground ring-1 ring-accent/40",
  scheduled: "bg-secondary text-secondary-foreground ring-1 ring-border",
  live: "bg-accent text-accent-foreground shadow-xs",
  completed: "bg-primary/10 text-primary ring-1 ring-primary/30",
  cancelled: "bg-destructive/10 text-destructive ring-1 ring-destructive/25",
  rejected: "bg-destructive/10 text-destructive ring-1 ring-destructive/25",
}

const statusLabels: Record<SessionStatus, string> = {
  pending_approval: "awaiting mentor",
  scheduled: "scheduled",
  live: "live",
  completed: "completed",
  cancelled: "cancelled",
  rejected: "rejected",
}

function PaymentBadge({ status }: { status?: string }) {
  const base = "h-6 gap-1 text-[11px] font-semibold whitespace-nowrap"
  switch (status) {
    case "paid":
      return (
        <Badge variant="outline" className={`${base} border-primary/40 text-primary`}>
          <BadgeCheck className="size-3.5" aria-hidden /> Paid
        </Badge>
      )
    case "pending":
      return (
        <Badge variant="outline" className={`${base} border-accent/50 bg-accent/10 text-foreground`}>
          <Clock3 className="size-3.5" aria-hidden /> Pending
        </Badge>
      )
    case "failed":
      return (
        <Badge variant="outline" className={`${base} border-destructive/40 text-destructive`}>
          <XCircle className="size-3.5" aria-hidden /> Failed
        </Badge>
      )
    case "cancelled":
      return (
        <Badge variant="outline" className={`${base} text-muted-foreground`}>
          <Ban className="size-3.5" aria-hidden /> Cancelled
        </Badge>
      )
    default:
      return <span className="text-muted-foreground">—</span>
  }
}

interface StatCard {
  label: string
  value: string
  icon: LucideIcon
  /** Soft tinted chip classes (teal/amber/destructive tokens). */
  chipClassName: string
}

export function DashboardPage() {
  const user = useAuthStore((state) => state.user)
  const { data: sessions, isLoading } = useMySessions()
  const queryClient = useQueryClient()
  const [searchParams, setSearchParams] = useSearchParams()

  const statsQuery = useQuery({
    queryKey: ["dashboard-stats"],
    queryFn: fetchDashboardStats,
    enabled: Boolean(user),
  })
  const totals = statsQuery.data?.totals
  const isMentor = user?.role === "mentor"

  // Landing from SSLCommerz: ?payment=success|failed|cancelled&session=…
  // The gateway IPN may lag the browser return, so on "success" poll
  // the session briefly until the server reports it paid, patching
  // the cached list as soon as it flips (Pending → Paid, Join Session).
  useEffect(() => {
    const payment = searchParams.get("payment")
    if (!payment) {
      return undefined
    }
    const sessionId = searchParams.get("session")
    setSearchParams({}, { replace: true })

    const refreshAll = () => {
      void queryClient.invalidateQueries({ queryKey: ["sessions", "mine"] })
      void queryClient.invalidateQueries({ queryKey: ["notifications", "mine"] })
      void queryClient.invalidateQueries({ queryKey: ["dashboard-stats"] })
    }

    if (payment === "failed") {
      toast.error("Payment failed. Please try paying again from your session row.")
      refreshAll()
      return undefined
    }
    if (payment === "cancelled") {
      toast.error("Payment was cancelled.")
      refreshAll()
      return undefined
    }
    if (payment !== "success") {
      return undefined
    }

    let cancelled = false
    void (async () => {
      let paid = false
      if (sessionId) {
        for (let attempt = 0; attempt < 10 && !paid && !cancelled; attempt++) {
          try {
            const session = await fetchSession(sessionId)
            if (session.payment_status === "paid") {
              paid = true
              queryClient.setQueryData(
                ["sessions", "mine"],
                (old: Awaited<ReturnType<typeof fetchSession>>[] | undefined) =>
                  old?.map((s) => (s.id === session.id ? session : s)),
              )
              break
            }
          } catch {
            // Gateway confirmation may lag; keep polling briefly.
          }
          if (!cancelled) {
            await new Promise((resolve) => window.setTimeout(resolve, 2_000))
          }
        }
      }
      if (cancelled) {
        return
      }
      if (paid) {
        toast.success("Payment successful — your session is ready to join!")
      } else {
        toast.info("Payment received — confirming with the gateway, this page will update automatically.")
      }
      refreshAll()
    })()

    return () => {
      cancelled = true
    }
  }, [searchParams, queryClient, setSearchParams])

  if (!user) {
    return null
  }

  const moneyNoun = isMentor ? "Earned" : "Spent"
  const statCards: StatCard[] = [
    {
      label: "Completed",
      value: String(totals?.completed_sessions ?? 0),
      icon: CheckCircle2,
      chipClassName: "bg-secondary text-primary",
    },
    {
      label: "Pending",
      value: String(totals?.pending_sessions ?? 0),
      icon: Clock3,
      chipClassName: "bg-accent/15 text-amber-700 ring-1 ring-accent/25 dark:text-accent",
    },
    {
      label: "Cancelled",
      value: String(totals?.cancelled_sessions ?? 0),
      icon: XCircle,
      chipClassName: "bg-destructive/10 text-destructive",
    },
    {
      label: `Total ${moneyNoun}`,
      value: formatPrice(totals?.money ?? 0),
      icon: Wallet,
      chipClassName: "bg-secondary text-primary",
    },
    {
      label: `Highest ${moneyNoun}`,
      value: formatPrice(totals?.highest_amount ?? 0),
      icon: TrendingUp,
      chipClassName: "bg-accent/15 text-amber-700 ring-1 ring-accent/25 dark:text-accent",
    },
    {
      label: `Average ${moneyNoun}`,
      value: formatPrice(totals?.average_amount ?? 0),
      icon: Sigma,
      chipClassName: "bg-secondary text-primary",
    },
  ]

  return (
    <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-8 sm:px-6 sm:py-10 lg:px-8">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0">
          <h1 className="flex flex-wrap items-center gap-2.5 text-2xl font-bold tracking-tight sm:text-3xl">
            Ahlan, {user.name.split(" ")[0]}!
            <Badge variant="secondary" className="gap-1 px-2.5 py-1 text-xs font-semibold capitalize ring-1 ring-primary/20">
              <GraduationCap className="size-3.5 text-primary" aria-hidden />
              {user.role}
              {isMentor && <Star className="size-3.5 fill-accent text-accent" aria-hidden />}
            </Badge>
          </h1>
          <p className="mt-2 max-w-xl leading-relaxed text-muted-foreground">
            {isMentor
              ? "Here are your teaching sessions. Status changes sync to students in real time."
              : "Your upcoming and past live sessions with mentors."}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button asChild variant="outline">
            <Link to={isMentor ? `/mentors/${user.id}` : `/students/${user.id}`}>View public profile</Link>
          </Button>
          <Button asChild variant="outline">
            <Link to="/profile/edit">Edit profile</Link>
          </Button>
        </div>
      </div>

      <div className="mt-8 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-3">
        {statCards.map((card) => {
          const Icon = card.icon
          return (
            <Card key={card.label} className="card-hover hover:border-primary/30">
              <CardContent className="flex items-center gap-3 p-4 sm:p-5">
                <span className={`flex size-10 shrink-0 items-center justify-center rounded-full ${card.chipClassName}`}>
                  <Icon className="size-5" aria-hidden />
                </span>
                <span className="min-w-0">
                  <span className="block truncate text-[11px] font-semibold tracking-wide text-muted-foreground uppercase">
                    {card.label}
                  </span>
                  <span className="block truncate text-xl font-bold text-foreground tabular-nums sm:text-2xl">
                    {statsQuery.isLoading ? "…" : card.value}
                  </span>
                </span>
              </CardContent>
            </Card>
          )
        })}
      </div>

      <Card className="mt-6 gap-0 overflow-hidden py-0">
        <CardHeader className="border-b border-border/70 px-4 py-5 sm:px-6">
          <CardTitle className="flex items-center gap-2">
            <CalendarClock className="size-5 text-primary" aria-hidden /> Your sessions
          </CardTitle>
          <CardDescription>Sessions update live for both mentor and student via Laravel Reverb broadcasting.</CardDescription>
        </CardHeader>
        <CardContent className="px-0 py-0 sm:px-2">{/* mobile: card list; md+: table */}
          {isLoading ? (
            <div className="space-y-3 px-2" aria-label="Loading sessions">
              <Skeleton className="h-14 w-full" />
              <Skeleton className="h-14 w-full" />
              <Skeleton className="h-14 w-full" />
            </div>
          ) : !sessions || sessions.length === 0 ? (
            <div className="px-4 py-12 text-center">
              <p className="font-medium">No sessions yet</p>
              <p className="mt-1 text-sm text-muted-foreground">
                {isMentor
                  ? "Wait for students to request a session with you."
                  : "Book a short session with a mentor to get started."}
              </p>
              {!isMentor && (
                <Button asChild variant="accent" className="mt-4">
                  <Link to="/mentors">Browse mentors</Link>
                </Button>
              )}
            </div>
          ) : (
            <>
              {/* Mobile / small tablet: stacked session cards (no horizontal scroll) */}
              <ul className="space-y-3 px-4 py-4 md:hidden">
                {sessions.map((session) => {
                  const other = isMentor ? session.student : session.mentor
                  const otherProfile = isMentor
                    ? other?.student_profile
                    : (other?.mentor_profile ?? other?.profile)
                  const when = new Date(session.scheduled_at)
                  return (
                    <li
                      key={session.id}
                      className="rounded-xl border border-border bg-background p-4 shadow-xs dark:bg-card"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <p className="min-w-0 font-medium break-words">{session.title}</p>
                        <Badge
                          className={`${statusStyles[session.status]} h-6 shrink-0 text-[11px] font-semibold`}
                        >
                          {session.status === "live" && (
                            <span className="size-1.5 animate-pulse-dot rounded-full bg-current" aria-hidden />
                          )}
                          {statusLabels[session.status]}
                        </Badge>
                      </div>

                      {other && (
                        <div className="mt-3 flex items-center gap-2.5">
                          <Avatar className="size-8 shrink-0">
                            {otherProfile?.avatar_url && (
                              <AvatarImage src={otherProfile.avatar_url} alt={other.name} />
                            )}
                            <AvatarFallback className="bg-secondary text-[11px] font-semibold text-primary">
                              {getInitials(other.name)}
                            </AvatarFallback>
                          </Avatar>
                          <Link
                            to={isMentor ? `/students/${other.id}` : `/mentors/${other.id}`}
                            className="min-w-0 truncate text-sm font-medium text-primary underline-offset-4 hover:underline"
                          >
                            {other.name}
                          </Link>
                          <span className="ml-auto shrink-0 text-sm font-semibold tabular-nums">
                            {formatPrice(session.price)}
                          </span>
                        </div>
                      )}

                      {session.student_note && (
                        <p className="mt-2.5 line-clamp-2 rounded-lg bg-muted/60 px-2.5 py-2 text-xs text-muted-foreground italic">
                          &ldquo;{session.student_note}&rdquo;
                        </p>
                      )}

                      <dl className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
                        <div>
                          <dt className="sr-only">When</dt>
                          <dd className="font-medium text-foreground">
                            {when.toLocaleDateString(undefined, { dateStyle: "medium" })}{" "}
                            <span className="font-normal text-muted-foreground">
                              · {when.toLocaleTimeString(undefined, { timeStyle: "short" })}
                            </span>
                          </dd>
                        </div>
                        <div>
                          <dt className="sr-only">Duration</dt>
                          <dd>{session.duration_minutes} min</dd>
                        </div>
                        <div className="ml-auto">
                          <dt className="sr-only">Payment</dt>
                          <dd>
                            <PaymentBadge status={session.payment_status} />
                          </dd>
                        </div>
                      </dl>

                      <div className="mt-3.5 border-t border-border/70 pt-3.5 [&>div]:flex-wrap [&_button]:flex-1 sm:[&_button]:flex-none">
                        <SessionActions session={session} />
                      </div>
                    </li>
                  )
                })}
              </ul>

              {/* md+: table */}
              <div className="hidden overflow-x-auto md:block">
                <Table className="min-w-[760px]">
              <TableHeader>
                <TableRow>
                  <TableHead>Session</TableHead>
                  <TableHead>With</TableHead>
                  <TableHead>When</TableHead>
                  <TableHead className="text-right">Duration</TableHead>
                  <TableHead className="text-right">Amount</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Payment</TableHead>
                  <TableHead className="text-right">Action</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {sessions.map((session) => {
                  const other = isMentor ? session.student : session.mentor
                  const otherProfile = isMentor
                    ? other?.student_profile
                    : (other?.mentor_profile ?? other?.profile)
                  const when = new Date(session.scheduled_at)
                  return (
                    <TableRow key={session.id}>
                      <TableCell className="max-w-56">
                        <p className="truncate font-medium">{session.title}</p>
                        {session.student_note && (
                          <p
                            className="mt-1 line-clamp-2 text-xs text-muted-foreground italic"
                            title={session.student_note}
                          >
                            &ldquo;{session.student_note}&rdquo;
                          </p>
                        )}
                      </TableCell>
                      <TableCell>
                        {other ? (
                          <span className="flex items-center gap-2">
                            <Avatar className="size-7 shrink-0">
                              {otherProfile?.avatar_url && <AvatarImage src={otherProfile.avatar_url} alt={other.name} />}
                              <AvatarFallback className="bg-secondary text-[11px] font-semibold text-primary">
                                {getInitials(other.name)}
                              </AvatarFallback>
                            </Avatar>
                            <Link
                              to={isMentor ? `/students/${other.id}` : `/mentors/${other.id}`}
                              className="max-w-36 truncate font-medium text-primary underline-offset-4 hover:underline"
                            >
                              {other.name}
                            </Link>
                          </span>
                        ) : (
                          <span className="text-muted-foreground">—</span>
                        )}
                      </TableCell>
                      <TableCell className="whitespace-nowrap text-muted-foreground">
                        <span className="block text-foreground">
                          {when.toLocaleDateString(undefined, { dateStyle: "medium" })}
                        </span>
                        <span className="text-xs">
                          {when.toLocaleTimeString(undefined, { timeStyle: "short" })}
                        </span>
                      </TableCell>
                      <TableCell className="text-right whitespace-nowrap">{session.duration_minutes} min</TableCell>
                      <TableCell className="text-right font-medium whitespace-nowrap">{formatPrice(session.price)}</TableCell>
                      <TableCell className="whitespace-nowrap">
                        <Badge className={`${statusStyles[session.status]} h-6 gap-1.5 text-[11px] font-semibold whitespace-nowrap`}>
                          {session.status === "live" && (
                            <span className="size-1.5 animate-pulse-dot rounded-full bg-current" aria-hidden />
                          )}
                          {statusLabels[session.status]}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <PaymentBadge status={session.payment_status} />
                      </TableCell>
                      <TableCell className="text-right">
                        <SessionActions session={session} className="justify-end" />
                      </TableCell>
                    </TableRow>
                  )
                })}
              </TableBody>
                </Table>
              </div>
            </>
          )}
        </CardContent>
      </Card>

      <StatsCharts />
    </main>
  )
}
