import { useQuery } from "@tanstack/react-query"
import { ClipboardList, Clock3, GraduationCap, MapPin, Star, UserRound } from "lucide-react"
import { Link, useParams } from "react-router-dom"

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import { AchievementsGrid, EducationTimeline, ReviewsList } from "@/features/profile/PublicSections"
import { SectionCard } from "@/features/profile/SectionCard"
import { PresenceDot, VerifiedBadge } from "@/features/profile/ProfileBadges"
import { fetchMentorReviews, fetchPublicMentor, occupationLabel } from "@/features/profile/api"
import { formatPrice, getInitials } from "@/lib/utils"
import { useAuthStore } from "@/stores/auth-store"

export function MentorProfilePage() {
  const { id = "" } = useParams()
  const currentUser = useAuthStore((state) => state.user)

  const mentorQuery = useQuery({
    queryKey: ["mentor-profile", id],
    queryFn: () => fetchPublicMentor(id),
    retry: false,
  })
  const reviewsQuery = useQuery({
    queryKey: ["mentor-reviews", id],
    queryFn: () => fetchMentorReviews(id),
    enabled: mentorQuery.isSuccess,
    retry: false,
  })

  if (mentorQuery.isLoading) {
    return (
      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-10 sm:px-6" aria-label="Loading profile">
        <Skeleton className="h-48 w-full" />
        <Skeleton className="mt-6 h-64 w-full" />
      </main>
    )
  }

  if (mentorQuery.isError || !mentorQuery.data) {
    return (
      <main className="mx-auto flex w-full max-w-xl flex-1 flex-col items-center px-4 py-24 text-center">
        <h1 className="text-2xl font-bold tracking-tight">Mentor not available yet</h1>
        <p className="mt-3 text-muted-foreground">
          This mentor hasn&apos;t completed verification, so their public profile isn&apos;t live.
          Browse other verified mentors meanwhile.
        </p>
        <Button asChild className="mt-8 bg-accent text-accent-foreground hover:bg-accent/90 dark:hover:bg-amber-300">
          <Link to="/mentors">Browse mentors</Link>
        </Button>
      </main>
    )
  }

  const user = mentorQuery.data
  const profile = user.profile ?? user.mentor_profile
  const isOwnProfile = currentUser?.id === user.id

  return (
    <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-10 sm:px-6 lg:px-8">
      <Card className="shadow-sm">
        <CardContent>
          <div className="flex flex-wrap items-center gap-4">
            <Avatar className="size-20 ring-1 ring-border">
              {profile?.avatar_url && <AvatarImage src={profile.avatar_url} alt={user.name} />}
              <AvatarFallback className="bg-primary text-2xl font-bold text-primary-foreground">
                {getInitials(user.name)}
              </AvatarFallback>
            </Avatar>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="truncate text-2xl font-bold tracking-tight">{user.name}</h1>
                {profile?.is_verified && <VerifiedBadge />}
                <PresenceDot isOnline={user.is_online} />
              </div>
              <p className="mt-1 text-primary">{profile?.headline}</p>
              <p className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-muted-foreground">
                <span className="inline-flex items-center gap-1">
                  <Star className="size-4 fill-accent text-accent" aria-hidden />
                  {profile && profile.rating > 0 ? profile.rating.toFixed(1) : "New mentor"}
                  {typeof profile?.reviews_count === "number" && ` (${profile.reviews_count} reviews)`}
                </span>
                {profile?.preferred_working_hours_from && (
                  <span className="inline-flex items-center gap-1">
                    <Clock3 className="size-4" aria-hidden />
                    {profile.preferred_working_hours_from} – {profile.preferred_working_hours_to}
                  </span>
                )}
                <span className="inline-flex items-center gap-1">
                  <MapPin className="size-4" aria-hidden /> Bangladesh
                </span>
              </p>
            </div>
            <div className="text-right">
              <p>
                <span className="text-2xl font-bold text-primary">{profile ? formatPrice(profile.hourly_rate) : "—"}</span>
                <span className="text-sm text-muted-foreground"> /hour</span>
              </p>
              {isOwnProfile ? (
                <Button asChild variant="outline" className="mt-2">
                  <Link to="/profile">Edit my profile</Link>
                </Button>
              ) : user.is_online ? (
                <Button asChild className="mt-2 bg-accent text-accent-foreground hover:bg-accent/90 dark:hover:bg-amber-300">
                  <Link to={`/mentors/${user.id}/book`} aria-label={`Book a session with ${user.name}`}>
                    Book a session
                  </Link>
                </Button>
              ) : (
                <Button disabled className="mt-2" title="This mentor is currently offline">
                  Book a session
                </Button>
              )}
            </div>
          </div>

          {profile && profile.expertise.length > 0 && (
            <div className="mt-5 flex flex-wrap gap-1.5 border-t border-border pt-4">
              {profile.expertise.map((skill) => (
                <Badge key={skill} variant="secondary" className="font-normal">{skill}</Badge>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_320px]">
        <div className="space-y-6">
          {profile?.bio && (
            <SectionCard icon={UserRound} title={`About ${user.name.split(" ")[0]}`}>
              <p className="leading-relaxed text-muted-foreground">{profile.bio}</p>
            </SectionCard>
          )}

          {profile && <EducationTimeline entries={profile.education_history ?? []} />}
          {profile && <AchievementsGrid achievements={profile.achievements ?? []} />}
          <ReviewsList reviews={reviewsQuery.data ?? []} />
        </div>

        <aside className="self-start lg:sticky lg:top-24">
          <SectionCard icon={ClipboardList} title="Quick facts">
            <div className="space-y-3 text-sm">
              <p className="flex items-center gap-2">
                <Star className="size-4 shrink-0 fill-accent text-accent" aria-hidden />
                <span>
                  <span className="text-muted-foreground">Average review: </span>
                  {profile && profile.rating > 0
                    ? `${profile.rating.toFixed(1)}/5${typeof profile.reviews_count === "number" ? ` · ${profile.reviews_count} reviews` : ""}`
                    : "No reviews yet"}
                </span>
              </p>
              {profile?.has_nid_photo && (
                <p className="flex items-center gap-2">
                  <span className="size-2 rounded-full bg-primary" aria-hidden /> NID verified
                </p>
              )}
              {profile?.has_occupation_proof && (
                <p className="flex items-center gap-2">
                  <span className="size-2 rounded-full bg-primary" aria-hidden /> Occupation ID verified
                </p>
              )}
              {profile?.occupation_type && (
                <p>
                  <span className="text-muted-foreground">Occupation: </span>
                  {occupationLabel(profile.occupation_type)}
                  {profile.occupation_detail && <span className="block text-muted-foreground">{profile.occupation_detail}</span>}
                </p>
              )}
              <p className="flex items-center gap-2">
                <GraduationCap className="size-4 text-primary" aria-hidden />
                {user.students_taught && user.students_taught > 0
                  ? `${user.students_taught} students taught`
                  : "No students taught yet"}
              </p>
              {profile?.working_days && profile.working_days.length > 0 && (
                <p>
                  <span className="text-muted-foreground">Available: </span>
                  {profile.working_days.join(", ")}
                </p>
              )}
              <p>
                <span className="text-muted-foreground">Member since: </span>
                {user.created_at ? new Date(user.created_at).toLocaleDateString(undefined, { dateStyle: "medium" }) : "—"}
              </p>
            </div>
          </SectionCard>
        </aside>
      </div>
    </main>
  )
}
