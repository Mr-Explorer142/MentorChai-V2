import { useQuery } from "@tanstack/react-query"
import { ArrowLeft, CalendarClock, Clock3 } from "lucide-react"
import { Link, useParams } from "react-router-dom"

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import { PresenceDot, VerifiedBadge } from "@/features/profile/ProfileBadges"
import { fetchPublicMentor } from "@/features/profile/api"
import { formatPrice, getInitials } from "@/lib/utils"

/**
 * Demo booking page — placeholder until the real booking flow is built.
 * Reached from the (online-only) Book buttons on mentor cards/profiles.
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
      <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-12 sm:px-6" aria-label="Loading booking page">
        <Skeleton className="h-36 w-full" />
        <Skeleton className="mt-6 h-64 w-full" />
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
        <Button asChild className="mt-8 bg-accent text-accent-foreground hover:bg-accent/90">
          <Link to="/mentors">Browse mentors</Link>
        </Button>
      </main>
    )
  }

  const user = mentorQuery.data
  const profile = user.profile ?? user.mentor_profile

  return (
    <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-12 sm:px-6">
      <h1 className="text-3xl font-bold tracking-tight">Book a session</h1>
      <p className="mt-2 text-muted-foreground">
        With <span className="font-medium text-foreground">{user.name}</span>
        {profile?.headline ? ` — ${profile.headline}` : ""}
      </p>

      {/* Mentor summary */}
      <Card className="mt-6">
        <CardContent className="flex flex-wrap items-center gap-4 pt-5">
          <Avatar className="size-16 shrink-0">
            {profile?.avatar_url && <AvatarImage src={profile.avatar_url} alt={user.name} />}
            <AvatarFallback className="bg-primary text-lg font-bold text-primary-foreground">
              {getInitials(user.name)}
            </AvatarFallback>
          </Avatar>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <p className="truncate text-lg font-semibold">{user.name}</p>
              {profile?.is_verified && <VerifiedBadge />}
              <PresenceDot isOnline={user.is_online} />
            </div>
            {profile?.headline && <p className="text-sm text-primary">{profile.headline}</p>}
            {profile && profile.expertise.length > 0 && (
              <div className="mt-2 flex flex-wrap gap-1.5">
                {profile.expertise.slice(0, 4).map((skill) => (
                  <Badge key={skill} variant="secondary" className="font-normal">{skill}</Badge>
                ))}
              </div>
            )}
          </div>
          {profile && (
            <div className="text-right">
              <p>
                <span className="text-xl font-bold text-primary">{formatPrice(profile.hourly_rate)}</span>
                <span className="text-sm text-muted-foreground"> /hour</span>
              </p>
              {profile.preferred_working_hours_from && (
                <p className="mt-1 flex items-center justify-end gap-1 text-xs text-muted-foreground">
                  <Clock3 className="size-3.5" aria-hidden />
                  {profile.preferred_working_hours_from} – {profile.preferred_working_hours_to}
                </p>
              )}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Built-later placeholder */}
      <Card className="mt-6 border-dashed">
        <CardHeader className="items-center pb-2 text-center">
          <span className="mb-2 flex size-14 items-center justify-center rounded-full bg-secondary text-primary">
            <CalendarClock className="size-7" aria-hidden />
          </span>
          <CardTitle className="text-xl">Booking is coming soon</CardTitle>
          <CardDescription className="max-w-md">
            This booking page will be built later. Session scheduling, duration selection
            and payment will live here — check back soon!
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col justify-center gap-3 pb-6 sm:flex-row">
          <Button asChild variant="outline">
            <Link to={`/mentors/${user.id}`}>
              <ArrowLeft aria-hidden /> Back to mentor profile
            </Link>
          </Button>
          <Button asChild className="bg-accent text-accent-foreground hover:bg-accent/90">
            <Link to="/mentors">Browse other mentors</Link>
          </Button>
        </CardContent>
      </Card>
    </main>
  )
}
