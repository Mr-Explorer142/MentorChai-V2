import { useQuery } from "@tanstack/react-query"
import { ArrowLeft, Clock3 } from "lucide-react"
import { Link, useParams } from "react-router-dom"

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import { BookingForm } from "@/features/booking/BookingForm"
import { PresenceDot, VerifiedBadge } from "@/features/profile/ProfileBadges"
import { fetchPublicMentor } from "@/features/profile/api"
import { formatPrice, getInitials } from "@/lib/utils"

/**
 * Booking page — reached from the (online-only) Book buttons on mentor
 * cards/profiles. Submitting sends the mentor a session request; after
 * they accept, the student pays via Pay Now on the dashboard and both
 * sides can then Join Now.
 */
export function BookingPage() {
  const { id = "" } = useParams()

  const mentorQuery = useQuery({
    queryKey: ["mentor-booking", id],
    queryFn: () => fetchPublicMentor(id),
    retry: false,
  })

  if (mentorQuery.isLoading) {
    return (
      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-12 sm:px-6" aria-label="Loading booking page">
        <Skeleton className="h-10 w-56" />
        <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
          <Skeleton className="h-96 w-full" />
          <Skeleton className="h-48 w-full" />
        </div>
      </main>
    )
  }

  if (mentorQuery.isError || !mentorQuery.data) {
    return (
      <main className="mx-auto flex w-full max-w-xl flex-1 flex-col items-center px-4 py-24 text-center">
        <h1 className="text-2xl font-bold tracking-tight">Mentor not available</h1>
        <p className="mt-3 text-muted-foreground">
          This mentor can&apos;t be booked right now. Browse other verified mentors instead.
        </p>
        <Button asChild variant="accent" className="mt-8">
          <Link to="/mentors">Browse mentors</Link>
        </Button>
      </main>
    )
  }

  const user = mentorQuery.data
  const profile = user.profile ?? user.mentor_profile

  return (
    <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-8 sm:px-6 sm:py-12">
      <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">Book a session</h1>
      <p className="mt-2 max-w-2xl leading-relaxed text-muted-foreground">
        With <span className="font-medium text-foreground">{user.name}</span>
        {profile?.headline ? ` — ${profile.headline}` : ""}
      </p>

      <div className="mt-6 grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
        {/* Request form (primary column) */}
        <div className="order-2 min-w-0 lg:order-1">
          <BookingForm mentor={user} />
        </div>

        {/* Mentor summary (sidebar on desktop, stacked first on mobile) */}
        <aside className="order-1 lg:order-2 lg:sticky lg:top-24" aria-label="Mentor summary">
          <Card className="overflow-hidden py-0">
            <div className="h-1.5 bg-primary" aria-hidden />
            <CardContent className="space-y-4 px-5 py-5">
              <p className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
                You&apos;re booking with
              </p>
              <div className="flex items-center gap-3.5">
                <Avatar className="size-14 shrink-0 ring-2 ring-primary/20 ring-offset-2 ring-offset-card">
                  {profile?.avatar_url && <AvatarImage src={profile.avatar_url} alt={user.name} />}
                  <AvatarFallback className="bg-primary text-lg font-bold text-primary-foreground">
                    {getInitials(user.name)}
                  </AvatarFallback>
                </Avatar>
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <p className="truncate font-semibold">{user.name}</p>
                    {profile?.is_verified && <VerifiedBadge />}
                  </div>
                  <PresenceDot isOnline={user.is_online} />
                </div>
              </div>

              {profile?.headline && <p className="text-sm leading-relaxed text-primary">{profile.headline}</p>}

              {profile && profile.expertise.length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  {profile.expertise.slice(0, 5).map((skill) => (
                    <Badge key={skill} variant="secondary" className="font-normal">
                      {skill}
                    </Badge>
                  ))}
                </div>
              )}

              {profile && (
                <dl className="space-y-2 border-t border-border pt-4 text-sm">
                  <div className="flex items-baseline justify-between gap-3">
                    <dt className="text-muted-foreground">Hourly rate</dt>
                    <dd>
                      <span className="text-lg font-bold text-primary tabular-nums">{formatPrice(profile.hourly_rate)}</span>
                      <span className="text-muted-foreground"> /hour</span>
                    </dd>
                  </div>
                  {profile.preferred_working_hours_from && (
                    <div className="flex items-center justify-between gap-3">
                      <dt className="text-muted-foreground">Usually available</dt>
                      <dd className="flex items-center gap-1 tabular-nums">
                        <Clock3 className="size-3.5 text-muted-foreground" aria-hidden />
                        {profile.preferred_working_hours_from} – {profile.preferred_working_hours_to}
                      </dd>
                    </div>
                  )}
                </dl>
              )}

              <p className="rounded-lg bg-secondary/70 px-3 py-2.5 text-xs leading-relaxed text-secondary-foreground">
                No payment yet — you pay from your dashboard only after this mentor accepts your request.
              </p>
            </CardContent>
          </Card>
        </aside>
      </div>

      <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
        <Button asChild variant="outline">
          <Link to={`/mentors/${user.id}`}>
            <ArrowLeft aria-hidden /> Back to mentor profile
          </Link>
        </Button>
        <Button asChild variant="ghost">
          <Link to="/mentors">Browse other mentors</Link>
        </Button>
      </div>
    </main>
  )
}
