import { useQueryClient } from "@tanstack/react-query"
import { CalendarClock, GraduationCap, Star, Video } from "lucide-react"
import { useEffect, useState } from "react"
import { Link, useNavigate, useSearchParams } from "react-router-dom"
import { toast } from "sonner"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import { getApiErrorMessage } from "@/lib/api-client"
import { updateSessionStatus, useMySessions } from "@/features/sessions/api"
import { StatsCharts } from "@/features/sessions/StatsCharts"
import { formatPrice } from "@/lib/utils"
import { useAuthStore } from "@/stores/auth-store"
import type { SessionStatus } from "@/types/api"

const statusStyles: Record<SessionStatus, string> = {
  scheduled: "bg-secondary text-secondary-foreground",
  live: "bg-accent text-accent-foreground",
  completed: "bg-primary text-primary-foreground",
  cancelled: "bg-destructive text-destructive-foreground",
}

export function DashboardPage() {
  const user = useAuthStore((state) => state.user)
  const { data: sessions, isLoading } = useMySessions()
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const [searchParams, setSearchParams] = useSearchParams()
  const [joiningId, setJoiningId] = useState<number | null>(null)

  // Landing from SSLCommerz: ?payment=success|failed|cancelled&session=…
  useEffect(() => {
    const payment = searchParams.get("payment")
    if (!payment) {
      return
    }
    if (payment === "success") {
      toast.success("Payment successful — your session is ready to join!")
    } else if (payment === "failed") {
      toast.error("Payment failed. Please try booking again.")
    } else if (payment === "cancelled") {
      toast.error("Payment was cancelled.")
    }
    void queryClient.invalidateQueries({ queryKey: ["sessions", "mine"] })
    setSearchParams({}, { replace: true })
  }, [searchParams, queryClient, setSearchParams])

  async function handleJoin(sessionId: number) {
    setJoiningId(sessionId)
    try {
      await updateSessionStatus(sessionId, "live")
      void queryClient.invalidateQueries({ queryKey: ["sessions", "mine"] })
      navigate(`/sessions/${sessionId}/video`)
    } catch (error) {
      toast.error(getApiErrorMessage(error, "Could not join the session. Please try again."))
      setJoiningId(null)
    }
  }

  if (!user) {
    return null
  }

  const upcoming = sessions?.filter((s) => s.status === "scheduled" || s.status === "live").length ?? 0
  const completed = sessions?.filter((s) => s.status === "completed").length ?? 0

  return (
    <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-12 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="flex items-center gap-2 text-sm font-medium text-primary">
            <GraduationCap className="size-4" aria-hidden /> {user.role === "mentor" ? "Mentor dashboard" : "Student dashboard"}
          </p>
          <h1 className="mt-1 text-3xl font-bold tracking-tight">Ahlan, {user.name.split(" ")[0]}!</h1>
          <p className="mt-2 text-muted-foreground">
            {user.role === "mentor"
              ? "Here are your teaching sessions. Status changes sync to students in real time."
              : "Your upcoming and past live sessions with mentors."}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button asChild variant="outline">
            <Link to={user.role === "mentor" ? `/mentors/${user.id}` : `/students/${user.id}`}>
              View public profile
            </Link>
          </Button>
          <Button asChild variant="outline">
            <Link to="/profile">Edit profile</Link>
          </Button>
        </div>
      </div>

      <div className="mt-10 grid gap-5 md:grid-cols-3">
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Upcoming sessions</CardDescription>
            <CardTitle className="text-3xl text-primary">{isLoading ? "…" : upcoming}</CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Completed sessions</CardDescription>
            <CardTitle className="text-3xl text-primary">{isLoading ? "…" : completed}</CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Account role</CardDescription>
            <CardTitle className="flex items-center gap-2 text-3xl text-primary capitalize">
              {user.role}
              {user.role === "mentor" && <Star className="size-6 fill-accent text-accent" aria-hidden />}
            </CardTitle>
          </CardHeader>
        </Card>
      </div>

      <Card className="mt-8">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <CalendarClock className="size-5 text-primary" aria-hidden /> Your sessions
          </CardTitle>
          <CardDescription>
            Sessions update live for both mentor and student via Laravel Reverb broadcasting.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="space-y-3" aria-label="Loading sessions">
              <Skeleton className="h-16 w-full" />
              <Skeleton className="h-16 w-full" />
              <Skeleton className="h-16 w-full" />
            </div>
          ) : !sessions || sessions.length === 0 ? (
            <div className="py-10 text-center">
              <p className="font-medium">No sessions yet</p>
              <p className="mt-1 text-sm text-muted-foreground">
                {user.role === "mentor"
                  ? "Create a session from the API, or wait for students to book you."
                  : "Book a short session with a mentor to get started."}
              </p>
              {user.role === "student" && (
                <Button asChild className="mt-4 bg-accent text-accent-foreground hover:bg-accent/90">
                  <Link to="/mentors">Browse mentors</Link>
                </Button>
              )}
            </div>
          ) : (
            <ul className="divide-y divide-border">
              {sessions.map((session) => (
                <li key={session.id} className="flex flex-wrap items-center gap-3 py-4">
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-medium">{session.title}</p>
                    {user.role === "mentor" && session.student && (
                      <p className="text-sm">
                        with{" "}
                        <Link to={`/students/${session.student.id}`} className="font-medium text-primary underline-offset-4 hover:underline">
                          {session.student.name}
                        </Link>
                      </p>
                    )}
                    {user.role === "student" && session.mentor && (
                      <p className="text-sm">
                        with{" "}
                        <Link to={`/mentors/${session.mentor.id}`} className="font-medium text-primary underline-offset-4 hover:underline">
                          {session.mentor.name}
                        </Link>
                      </p>
                    )}
                    <p className="text-sm text-muted-foreground">
                      {new Date(session.scheduled_at).toLocaleString(undefined, {
                        dateStyle: "medium",
                        timeStyle: "short",
                      })}{" "}
                      · {session.duration_minutes} min · {formatPrice(session.price)}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    {session.payment_status && session.payment_status !== "paid" && (
                      <Badge variant="outline">payment {session.payment_status}</Badge>
                    )}
                    <Badge className={statusStyles[session.status]}>{session.status}</Badge>
                    {session.payment_status === "paid" &&
                      (session.status === "scheduled" || session.status === "live") && (
                        <Button
                          size="sm"
                          className="bg-accent text-accent-foreground hover:bg-accent/90"
                          disabled={joiningId === session.id}
                          onClick={() => void handleJoin(session.id)}
                        >
                          <Video aria-hidden /> {joiningId === session.id ? "Joining…" : "Join Now"}
                        </Button>
                      )}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>

      <StatsCharts />
    </main>
  )
}
